/**
 * lib/blogData.js — where the blog pages get their data, fastest first:
 *   1. memory: anything already loaded this visit (going back is instant)
 *   2. static: /blog-data/*.json written at build time, from Vercel's CDN
 *   3. fresh:  the API (CDN-cached), for posts and edits newer than the build
 * Pages show 1 or 2 straight away and then replace it with 3.
 * (Data embedded in a prerendered page's HTML is read by the pages themselves.)
 */

import api from './api';
import { BLOG_PAGE_SIZE, blogListJsonPath, blogPostJsonPath } from './blogShared';

const lists = new Map(); // page -> { blogs, total, page, limit, totalPages }
const posts = new Map(); // slug -> full post
const prefetches = new Map(); // slug -> Promise, so a post is prefetched once

const isList = (d) => Array.isArray(d?.blogs);
const isPost = (d) => typeof d?.slug === 'string';

async function getStatic(url, valid) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const data = await res.json(); // throws on an HTML fallback page (e.g. in dev)
  if (!valid(data)) throw new Error(`${url}: unexpected data`);
  return data;
}

function check(valid, what) {
  return ({ data }) => {
    if (!valid(data)) throw new Error(`Unexpected ${what} response`);
    return data;
  };
}

/* ── List ──────────────────────────────────────────────────── */

export const cachedList = (page) => lists.get(page) || null;
export const rememberList = (page, data) => { if (isList(data)) lists.set(page, data); };

export async function fetchListStatic(page) {
  const data = await getStatic(blogListJsonPath(page), isList);
  if (!lists.has(page)) lists.set(page, data); // never replace a fresher copy
  return data;
}

export async function fetchListFresh(page) {
  const data = await api.get('/api/blogs', { params: { page, limit: BLOG_PAGE_SIZE } })
    .then(check(isList, '/api/blogs'));
  lists.set(page, data);
  return data;
}

/* ── Post ──────────────────────────────────────────────────── */

export const cachedPost = (slug) => posts.get(slug) || null;
export const rememberPost = (data) => { if (isPost(data)) posts.set(data.slug.trim(), data); };

export async function fetchPostStatic(slug) {
  const data = await getStatic(blogPostJsonPath(slug), isPost);
  if (!posts.has(slug)) posts.set(slug, data);
  return data;
}

export async function fetchPostFresh(slug) {
  const data = await api.get(`/api/blogs/${encodeURIComponent(slug)}`)
    .then(check(isPost, '/api/blogs/:slug'));
  posts.set(slug, data);
  return data;
}

/** Warm the cache before the click (card hover / touch / focus). */
export function prefetchPost(slug) {
  if (posts.has(slug) || prefetches.has(slug)) return;
  prefetches.set(slug, fetchPostStatic(slug).catch(() => prefetches.delete(slug)));
}
