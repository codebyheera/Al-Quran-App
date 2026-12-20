/**
 * lib/aiStatus.js — "Noor is in high demand": shared across server instances
 *
 * When every AI model has hit its rate limit (Groq's daily cap on each model,
 * Gemini's too), Ask Noor can't answer anyone, whatever their own allowance.
 * The time it should clear is kept in Supabase (ai_status, see
 * scripts/ask_noor_setup.sql), not server memory, so every serverless
 * instance, and so every visitor's page, sees the same state.
 *
 * Nothing here throws: if the table is missing or the database is down, the
 * page simply shows no note.
 */

import { supabase } from './supabase.js';

const ROW_ID = 'ai';
// A provider's retry-after can be seconds (per-minute limit) or hours (daily
// limit). Clamped so a short blip still shows the note for a little while,
// and a long wait gets re-checked by a real question within the hour.
const MIN_BUSY_MS = 2 * 60 * 1000;
const MAX_BUSY_MS = 60 * 60 * 1000;

/** ISO time until which Noor is busy, or null when it isn't. */
export async function getBusyUntil() {
  try {
    const { data, error } = await supabase.from('ai_status').select('busy_until').eq('id', ROW_ID).maybeSingle();
    if (error) throw error;
    const until = data?.busy_until ? new Date(data.busy_until).getTime() : 0;
    return until > Date.now() ? new Date(until).toISOString() : null;
  } catch (err) {
    console.error('[aiStatus] read failed:', err.message);
    return null;
  }
}

/** Every model is rate limited until about `retryAt` (epoch ms). Returns the ISO time stored. */
export async function markBusy(retryAt) {
  const now = Date.now();
  const wait = Math.min(Math.max((Number(retryAt) || 0) - now, MIN_BUSY_MS), MAX_BUSY_MS);
  const until = new Date(now + wait).toISOString();
  try {
    const { error } = await supabase
      .from('ai_status')
      .upsert({ id: ROW_ID, busy_until: until, updated_at: new Date(now).toISOString() });
    if (error) throw error;
  } catch (err) {
    console.error('[aiStatus] mark failed:', err.message);
  }
  return until;
}

/** An answer came through: Noor isn't busy any more. */
export async function clearBusy() {
  try {
    const { error } = await supabase
      .from('ai_status')
      .update({ busy_until: null, updated_at: new Date().toISOString() })
      .eq('id', ROW_ID)
      .not('busy_until', 'is', null);
    if (error) throw error;
  } catch (err) {
    console.error('[aiStatus] clear failed:', err.message);
  }
}
