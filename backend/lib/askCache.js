/**
 * lib/askCache.js — Saved answers for repeated Ask Noor questions
 *
 * Many visitors ask the same things ("roza ki niyyat", "how to pray witr"),
 * especially in Ramadan. The first answer to a question is saved, and later
 * visitors asking the same question get it straight from Supabase: no AI call,
 * no wait, and nothing taken from their daily allowance.
 *
 * Only a conversation's FIRST question is cached or served from cache: a
 * follow-up ("and for women?") means something different in each conversation.
 *
 * To change a saved answer by hand, edit its row in ai_answer_cache; to drop
 * it, delete the row and the next visitor gets a fresh one.
 */

import { supabase } from './supabase.js';

const CACHE_DAYS = Number.parseInt(process.env.ASK_CACHE_DAYS, 10) || 30;
const MAX_KEY_LENGTH = 300;

/**
 * Same key for questions that differ only in case, spacing or punctuation:
 * "What is Zakat?" / "what is zakat" / "WHAT IS ZAKAT ??" → "what is zakat".
 * Letters of every script are kept, so Urdu and Arabic questions work too.
 */
export function questionKey(question) {
  return String(question || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_KEY_LENGTH);
}

/** The saved answer for a question, or null. Never throws. */
export async function getCachedAnswer(question) {
  const key = questionKey(question);
  if (!key) return null;

  const since = new Date(Date.now() - CACHE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('ai_answer_cache')
    .select('reply, sources')
    .eq('question_key', key)
    .gte('created_at', since)
    .maybeSingle();

  if (error) {
    console.error('[askCache] read failed:', error.message);
    return null;
  }
  if (!data) return null;

  supabase.rpc('ai_cache_hit', { p_key: key }).then(({ error: hitError }) => {
    if (hitError) console.error('[askCache] hit count failed:', hitError.message);
  });
  return { reply: data.reply, sources: Array.isArray(data.sources) ? data.sources : [] };
}

/** Saves (or refreshes) the answer to a question. Never throws. */
export async function saveAnswer(question, reply, sources) {
  const key = questionKey(question);
  if (!key || !reply) return;

  const { error } = await supabase.from('ai_answer_cache').upsert(
    {
      question_key: key,
      question: String(question).slice(0, 600),
      reply: reply.slice(0, 6000),
      sources: sources || [],
      created_at: new Date().toISOString(),
      hits: 0,
    },
    { onConflict: 'question_key' },
  );
  if (error) console.error('[askCache] save failed:', error.message);

  // Answers older than CACHE_DAYS are never served; delete them too, as the
  // Privacy Policy promises ("kept for about 30 days").
  const cutoff = new Date(Date.now() - CACHE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { error: pruneError } = await supabase.from('ai_answer_cache').delete().lt('created_at', cutoff);
  if (pruneError) console.error('[askCache] prune failed:', pruneError.message);
}
