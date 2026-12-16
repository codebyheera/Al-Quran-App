/**
 * lib/api.js — Shared Axios instance
 *
 * In development:  VITE_API_URL is not set, so BASE is '' (empty string).
 *                  Vite's dev proxy rewrites /api/* → http://localhost:5000/api/*
 *
 * In production:   VITE_API_URL is set to the deployed backend URL, e.g.
 *                  https://api.alquranhub.org
 *                  All /api/* calls are prefixed with that URL.
 */

import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL ?? '';

// Without a timeout a connection that stalls (mobile data, a dropped QUIC
// connection) never settles, and pages like a Surah or Juz show their loader
// forever. 25s is long enough for the largest Surah on a slow connection;
// a request that needs longer (the chatbot) passes its own `timeout`.
const api = axios.create({ baseURL: BASE, timeout: 25000 });

// Some networks intermittently reset the TLS connection to the API host, so the
// first request fails with no response while a moment later the same request
// works. Retry GETs that got no response at all (never 4xx/5xx) a few times —
// timeouts included; a request cancelled by its page is never retried.
const MAX_RETRIES = 2;
api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isNetworkError = !error.response && error.code !== 'ERR_CANCELED';
  const isGet = (config?.method || 'get').toLowerCase() === 'get';
  if (!config || !isNetworkError || !isGet) throw error;

  config.__retryCount = (config.__retryCount || 0) + 1;
  if (config.__retryCount > MAX_RETRIES) throw error;

  await new Promise((resolve) => setTimeout(resolve, 400 * config.__retryCount));
  return api(config);
});

export default api;
