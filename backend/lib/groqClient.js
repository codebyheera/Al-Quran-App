/**
 * lib/groqClient.js — Reusable chat-completion client with failover (ESM)
 *
 * Every LLM call in the app (Ask Noor, the chatbot, …) goes through
 * getChatCompletion(), so key handling, timeouts and failover live in one place.
 *
 * Failover order, first answer wins:
 *   1. Groq, main model (GROQ_MODEL), on every Groq key in turn
 *   2. Groq, fallback models (GROQ_FALLBACK_MODEL, then GROQ_EXTRA_MODELS), on every key
 *   3. Google Gemini (GEMINI_API_KEY), if set
 *
 * Each Groq model has its own daily request limit (free tier: 100 a day), so
 * every extra fallback model adds that many answers a day.
 *
 * A model that times out or returns a 5xx is slow or down on Groq's side, for
 * every key: it is skipped for the rest of the request and, briefly, for later
 * requests too, so "Try again" goes straight to a model that answers instead of
 * waiting on the same slow one again.
 *
 * Groq keys, in this order (duplicates and blanks ignored):
 *   GROQ_API_KEY, GROQ_API_KEY_BACKUP, then GROQ_API_KEYS (comma-separated).
 *   Groq's limits apply per account (organization), not per key: keys of the
 *   SAME account share one limit, so only keys of separate accounts add room.
 *
 * A key that hits its rate limit (429) is skipped for the time Groq's
 * retry-after asks for, so later requests go straight to a key that works
 * instead of waiting on one that's known to be out. That memory is per server
 * instance, which is fine: a skipped key is only an optimisation.
 *
 * When nothing can answer, throws AIUnavailableError — callers show a friendly
 * "busy, try again in a minute" message instead of an error.
 */

import axios from 'axios';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
// Gemini's OpenAI-compatible endpoint: same request/response shape as Groq.
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

// Avoid the `groq/compound*` models as defaults — they can call tools like live
// web search, which would undermine "answer only from the provided context".
// Model names change over time: check console.groq.com/docs/models.
const DEFAULT_MODEL  = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
// Each Groq model has its own free limits, so a smaller model still answers
// when the main one is rate limited on every key.
const FALLBACK_MODEL = process.env.GROQ_FALLBACK_MODEL || 'openai/gpt-oss-20b';
// Last Groq resort, comma-separated. Tested with the Ask Noor prompt: fine in
// English and Roman Urdu (without that prompt its Roman Urdu is poor).
const EXTRA_MODELS = (process.env.GROQ_EXTRA_MODELS ?? 'qwen/qwen3.8-27b')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
// gemini-2.5-* is closed to new keys. The lite model answers in ~3s; the full
// gemini-3.5-flash took ~18s in testing, longer than CALL_TIMEOUT_MS.
const GEMINI_MODEL   = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

// A normal answer takes 1-5s. Short enough that a stuck model still leaves
// time for two fallbacks inside the deadline.
const CALL_TIMEOUT_MS = 11000;
// Whole failover chain must finish inside this, or the serverless function
// (and the visitor) would wait on one slow attempt after another. The Ask page
// waits 45s, so this leaves room for the site lookup and database calls.
const DEFAULT_DEADLINE_MS = 34000;

const DEFAULT_COOLDOWN_MS = 60 * 1000;
const MAX_COOLDOWN_MS = 60 * 60 * 1000;
const BAD_KEY_COOLDOWN_MS = 60 * 60 * 1000;
// How long a model that timed out / returned 5xx is skipped by later requests.
const SLOW_MODEL_COOLDOWN_MS = 90 * 1000;

export class AIUnavailableError extends Error {
  /**
   * @param {string} [message]
   * @param {{ rateLimited?: boolean, retryAt?: number|null }} [info]
   *   rateLimited: every model on every key was at its rate limit (not just
   *   slow or down); retryAt: epoch ms when the first of them frees up.
   */
  constructor(message = 'All AI providers are busy or unavailable.', { rateLimited = false, retryAt = null } = {}) {
    super(message);
    this.name = 'AIUnavailableError';
    this.code = 'AI_UNAVAILABLE';
    this.rateLimited = rateLimited;
    this.retryAt = retryAt;
  }
}

function groqKeys() {
  const raw = [process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_BACKUP, process.env.GROQ_API_KEYS];
  const keys = raw
    .filter(Boolean)
    .flatMap((value) => value.split(','))
    .map((key) => key.trim())
    .filter(Boolean);
  return [...new Set(keys)];
}

// "provider|model|key" (one key) or "provider|model" (the model on every key)
// → epoch ms until which it is skipped.
const cooldowns = new Map();

const coolKey = (attempt) => `${attempt.provider}|${attempt.model}|${attempt.apiKey}`;
const modelKey = (attempt) => `${attempt.provider}|${attempt.model}`;

function cooling(key) {
  const until = cooldowns.get(key);
  if (!until) return false;
  if (Date.now() >= until) {
    cooldowns.delete(key);
    return false;
  }
  return true;
}

const isCooling = (attempt) => cooling(coolKey(attempt)) || cooling(modelKey(attempt));

function retryAfterMs(err) {
  const header = err.response?.headers?.['retry-after'];
  const seconds = Number.parseFloat(header);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds * 1000, MAX_COOLDOWN_MS);
  }
  return DEFAULT_COOLDOWN_MS;
}

// Short, key-free label for logs: never print the key itself.
function label(attempt) {
  const index = attempt.keyIndex === undefined ? '' : ` key#${attempt.keyIndex + 1}`;
  return `${attempt.provider}:${attempt.model}${index}`;
}

function buildAttempts(options) {
  const keys = groqKeys();
  // A caller that names its model (e.g. the chatbot's web-search model) gets
  // only that model; switching it would change what the call can do.
  const models = options.model ? [options.model] : [...new Set([DEFAULT_MODEL, FALLBACK_MODEL, ...EXTRA_MODELS])];

  const attempts = [];
  for (const model of models) {
    keys.forEach((apiKey, keyIndex) => {
      attempts.push({ provider: 'groq', url: GROQ_API_URL, model, apiKey, keyIndex });
    });
  }
  if (!options.model && process.env.GEMINI_API_KEY) {
    attempts.push({ provider: 'gemini', url: GEMINI_API_URL, model: GEMINI_MODEL, apiKey: process.env.GEMINI_API_KEY });
  }
  return attempts;
}

// Gemini's OpenAI-compatible endpoint keeps only one system message: sent two
// (Ask Noor's rules + its script hint), it silently dropped the rules, and the
// answer quoted Ayahs and hadith from memory. So Gemini gets them as one.
function mergeSystemMessages(messages) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content);
  if (system.length < 2) return messages;
  return [{ role: 'system', content: system.join('\n\n') }, ...messages.filter((m) => m.role !== 'system')];
}

function buildPayload(attempt, messages, { temperature, maxTokens, reasoningEffort }) {
  const payload = {
    model: attempt.model,
    messages: attempt.provider === 'gemini' ? mergeSystemMessages(messages) : messages,
    temperature,
    max_tokens: maxTokens,
  };
  // gpt-oss models think before answering, and that thinking counts toward
  // max_tokens; "low" keeps it short so the answer itself isn't cut off.
  // Other models reject the parameter, so it's only sent to gpt-oss.
  if (reasoningEffort && attempt.provider === 'groq' && attempt.model.startsWith('openai/gpt-oss')) {
    payload.reasoning_effort = reasoningEffort;
  }
  // Qwen thinks only when asked and keeps that thinking out of the answer;
  // a little of it ("low") gave noticeably better answers in testing.
  if (reasoningEffort && attempt.provider === 'groq' && attempt.model.startsWith('qwen/')) {
    payload.reasoning_effort = 'low';
  }
  return payload;
}

async function callProvider(attempt, payload, timeout) {
  const { data } = await axios.post(attempt.url, payload, {
    headers: {
      Authorization: `Bearer ${attempt.apiKey}`,
      'Content-Type': 'application/json',
    },
    timeout,
  });
  const text = data?.choices?.[0]?.message?.content || '';
  // Some reasoning models put their thinking inline; it's never part of the answer.
  return text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

/**
 * @param {Array<{role: 'system'|'user'|'assistant', content: string}>} messages
 * @param {{
 *   model?: string,            // pin one model (no model/provider fallback)
 *   temperature?: number,
 *   maxTokens?: number,
 *   reasoningEffort?: 'low'|'medium'|'high', // gpt-oss models only
 *   deadlineMs?: number,       // budget for the whole failover chain
 * }} [options]
 * @returns {Promise<string>} the reply text ('' only if every provider answered empty)
 * @throws {AIUnavailableError} when no provider could answer
 */
export async function getChatCompletion(messages, options = {}) {
  const { temperature = 0.4, maxTokens = 500, reasoningEffort, deadlineMs = DEFAULT_DEADLINE_MS } = options;

  const attempts = buildAttempts(options);
  if (!attempts.length) {
    throw new Error('No AI key configured: set GROQ_API_KEY (or GROQ_API_KEYS / GEMINI_API_KEY).');
  }

  const startedAt = Date.now();
  let lastError = null;
  let gotEmptyReply = false;
  // "provider|model" not to try again in this request: rejected as a bad
  // request, or too slow / down (then on every key, as it is Groq's side).
  const failedModels = new Set();
  // Models our request is simply wrong for (400/404): they'd never answer, so
  // they don't stop the chain from counting as "every model rate limited".
  const brokenModels = new Set();

  for (const attempt of attempts) {
    if (isCooling(attempt) || failedModels.has(modelKey(attempt))) continue;

    const remaining = deadlineMs - (Date.now() - startedAt);
    if (remaining < 3000) break;

    try {
      const text = await callProvider(
        attempt,
        buildPayload(attempt, messages, { temperature, maxTokens, reasoningEffort }),
        Math.min(CALL_TIMEOUT_MS, remaining),
      );
      if (text) return text;
      // An empty answer (e.g. the model spent its tokens thinking): the next
      // provider may still produce one.
      gotEmptyReply = true;
    } catch (err) {
      lastError = err;
      const status = err.response?.status;

      if (status === 429) {
        cooldowns.set(coolKey(attempt), Date.now() + retryAfterMs(err));
      } else if (status === 401 || status === 403) {
        // Revoked/invalid key: no point retrying it on every request.
        cooldowns.set(coolKey(attempt), Date.now() + BAD_KEY_COOLDOWN_MS);
      } else if (status === 400 || status === 404) {
        // Our request itself is wrong for this model (bad parameter, model
        // renamed): the same model fails on every key, other models may not.
        failedModels.add(modelKey(attempt));
        brokenModels.add(modelKey(attempt));
      } else if (!err.response || status >= 500) {
        // Timeout, dropped connection or 5xx: the model is slow or down for
        // everyone. Don't spend the deadline on it with the next key, and let
        // the next few requests skip it too.
        failedModels.add(modelKey(attempt));
        cooldowns.set(modelKey(attempt), Date.now() + SLOW_MODEL_COOLDOWN_MS);
      }
      // 413 (request too big for this key's per-minute token limit): just move
      // on to the next attempt.
      console.warn(`[ai] ${label(attempt)} failed: ${status ?? err.code ?? err.message}`);
    }
  }

  if (gotEmptyReply) return '';

  // Rate limited everywhere: each attempt's key is in a 429 (or bad-key)
  // cooldown, apart from models that could never answer anyway.
  const limitedUntil = attempts
    .filter((a) => !brokenModels.has(modelKey(a)))
    .map((a) => (cooling(coolKey(a)) ? cooldowns.get(coolKey(a)) : null));
  const rateLimited = limitedUntil.length > 0 && limitedUntil.every(Boolean);
  throw new AIUnavailableError(
    lastError ? `All AI providers failed; last error: ${lastError.message}` : undefined,
    { rateLimited, retryAt: rateLimited ? Math.min(...limitedUntil) : null },
  );
}
