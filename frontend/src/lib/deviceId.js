/**
 * lib/deviceId.js — A random, anonymous id for this browser
 *
 * Ask Noor's daily question limit is per visitor, not per IP (many mobile
 * users share one IP), so each browser keeps one random id and sends it as
 * the X-Device-Id header. It identifies nothing about the person: it's made
 * here, from random numbers, and never leaves this site's own API.
 */

const STORAGE_KEY = 'alqh_device_id';

function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

let memoryId = null; // when localStorage is blocked (some private modes)

export function getDeviceId() {
  try {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id || !/^[a-zA-Z0-9-]{16,64}$/.test(id)) {
      id = randomId();
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    memoryId ||= randomId();
    return memoryId;
  }
}
