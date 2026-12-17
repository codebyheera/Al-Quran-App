/**
 * lib/askQuota.js — Ask Noor's daily question allowance, per visitor
 *
 * A visitor is identified by the random device id their browser keeps
 * (X-Device-Id header, see frontend lib/deviceId.js), never by IP: on mobile
 * networks many people share one IP, and an IP limit would lock all of them
 * out together. The day resets at midnight Pakistan time.
 *
 * Counts live in Supabase (scripts/ask_noor_setup.sql) rather than server
 * memory, because every serverless instance has its own memory: a limit kept
 * there would reset whenever a request landed on a different instance.
 *
 * A question is reserved before the AI is called and refunded if no answer
 * comes back, so visitors are only charged for answers they actually get.
 */

import { supabase } from './supabase.js';

export const DAILY_LIMIT = Number.parseInt(process.env.ASK_DAILY_LIMIT, 10) || 10;
const TIME_ZONE = 'Asia/Karachi';
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan has no daylight saving

const DEVICE_ID_RE = /^[a-zA-Z0-9-]{16,64}$/;

/** The visitor's quota key, or null if the request carries no usable id. */
export function quotaKeyFrom(req) {
  const id = String(req.headers['x-device-id'] || '').trim();
  return DEVICE_ID_RE.test(id) ? `device:${id}` : null;
}

/** Today's date in Pakistan as YYYY-MM-DD. */
export function todayPk(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

/** When today's allowance resets: next midnight in Pakistan, as ISO-8601 UTC. */
export function resetAt(now = new Date()) {
  const [y, m, d] = todayPk(now).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1) - PKT_OFFSET_MS).toISOString();
}

function quotaInfo(used) {
  const safeUsed = Math.min(Math.max(used, 0), DAILY_LIMIT);
  return { limit: DAILY_LIMIT, used: safeUsed, remaining: DAILY_LIMIT - safeUsed, resetAt: resetAt() };
}

/** Current allowance for a visitor. Throws if the DB can't be read. */
export async function getQuota(key) {
  const { data, error } = await supabase
    .from('ai_usage')
    .select('count')
    .eq('user_key', key)
    .eq('day', todayPk())
    .maybeSingle();
  if (error) throw error;
  return quotaInfo(data?.count || 0);
}

/**
 * Takes one question from today's allowance.
 * @returns {Promise<{ ok: boolean, day: string, quota: object }>} ok=false when the limit is reached
 */
export async function reserveQuestion(key) {
  const day = todayPk();
  const { data, error } = await supabase.rpc('ai_usage_reserve', { p_key: key, p_day: day, p_limit: DAILY_LIMIT });
  if (error) throw error;
  if (data === -1) return { ok: false, day, quota: quotaInfo(DAILY_LIMIT) };
  return { ok: true, day, quota: quotaInfo(data) };
}

/** Gives a reserved question back (no answer was produced). Never throws. */
export async function refundQuestion(key, day) {
  const { error } = await supabase.rpc('ai_usage_refund', { p_key: key, p_day: day });
  if (error) console.error('[askQuota] refund failed:', error.message);
}
