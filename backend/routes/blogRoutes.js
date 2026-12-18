/**
 * routes/blogRoutes.js — Blog endpoints (ESM)
 * GET /api/blogs          — paginated published blogs (+ reading_time in minutes)
 * GET /api/blogs/:slug    — single published blog by slug
 * POST /api/blogs/:slug/feedback — "Was this helpful?" vote
 */

import express from 'express';
import { supabase } from '../lib/supabase.js';
import { reportError } from '../lib/reportError.js';
import { setPublicCache } from '../lib/upstream.js';

const router = express.Router();

// Blog responses took 2–5 s uncached (serverless cold start + Supabase).
// Vercel's CDN keeps a copy for 5 min and then serves it while it fetches a
// fresh one in the background, so visitors get it in ~0.1 s and a published
// or edited post shows up within about 5 min. Browsers keep it 1 min.
const BLOG_CACHE = { maxAge: 60, sMaxAge: 300, swr: 86400 };

/** Same estimate as BlogPost.jsx (words / 200 wpm) so card and post agree */
function readingTime(htmlContent) {
  if (!htmlContent) return 1;
  const words = htmlContent.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * GET /api/blogs
 * Query params: ?page=1&limit=10
 * Returns { blogs, total, page, limit, totalPages }
 */
router.get('/', async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const from  = (page - 1) * limit;
    const to    = from + limit - 1;

    const { data: blogs, error, count } = await supabase
      .from('blogs')
      .select(
        'id, title, slug, excerpt, cover_image, category, tags, author, created_at, content',
        { count: 'exact' }
      )
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    // content is fetched only to measure it; the list response stays small
    const list = (blogs || []).map(({ content, ...blog }) => ({
      ...blog,
      reading_time: readingTime(content),
    }));

    setPublicCache(res, BLOG_CACHE);
    res.json({
      blogs:      list,
      total:      count  || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (err) {
    await reportError(err, { route: 'GET /api/blogs' });
    res.status(500).json({ error: 'Failed to fetch blogs.' });
  }
});

/**
 * GET /api/blogs/:slug
 * Returns the full blog post or 404
 */
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    const { data: blog, error } = await supabase
      .from('blogs')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .single();

    if (error || !blog) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    setPublicCache(res, BLOG_CACHE);
    res.json(blog);
  } catch (err) {
    await reportError(err, { route: 'GET /api/blogs/:slug', extra: { slug: req.params.slug } });
    res.status(500).json({ error: 'Failed to fetch blog post.' });
  }
});

/**
 * POST /api/blogs/:slug/feedback — "Was this helpful?" (see
 * scripts/blog_feedback_setup.sql). Header X-Device-Id (frontend
 * lib/deviceId.js); body { helpful: boolean, comment?: string }.
 * One vote per device per post: voting again changes it, and a comment sent
 * after the vote is added to it. Returns { ok: true }.
 */
const DEVICE_ID_RE = /^[a-zA-Z0-9-]{16,64}$/;
const SLUG_RE = /^[a-z0-9-]{1,200}$/;
const MAX_COMMENT = 500;

router.post('/:slug/feedback', async (req, res) => {
  const { slug } = req.params;
  const deviceKey = String(req.headers['x-device-id'] || '').trim();
  const { helpful, comment } = req.body || {};

  if (!SLUG_RE.test(slug)) return res.status(404).json({ error: 'Blog post not found.' });
  if (!DEVICE_ID_RE.test(deviceKey)) return res.status(400).json({ error: 'Missing or invalid X-Device-Id header.' });
  if (typeof helpful !== 'boolean') return res.status(400).json({ error: '"helpful" must be true or false.' });
  if (comment !== undefined && comment !== null && typeof comment !== 'string') {
    return res.status(400).json({ error: '"comment" must be text.' });
  }
  const text = typeof comment === 'string' ? comment.trim() : '';
  if (text.length > MAX_COMMENT) {
    return res.status(400).json({ error: `Comment is too long (max ${MAX_COMMENT} characters).` });
  }

  try {
    const { data: blog, error: findError } = await supabase
      .from('blogs')
      .select('id')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    if (findError) throw findError;
    if (!blog) return res.status(404).json({ error: 'Blog post not found.' });

    const row = { blog_id: blog.id, device_key: deviceKey, helpful, updated_at: new Date().toISOString() };
    // Only columns sent are updated on a repeat vote, so a vote without a
    // comment keeps the comment the visitor left before.
    if (text) row.comment = text;

    const { error } = await supabase
      .from('blog_feedback')
      .upsert(row, { onConflict: 'blog_id,device_key' });
    if (error) throw error;

    res.set('Cache-Control', 'no-store');
    res.json({ ok: true });
  } catch (err) {
    await reportError(err, { route: 'POST /api/blogs/:slug/feedback', extra: { slug } });
    res.status(500).json({ error: 'Could not save your feedback. Please try again.' });
  }
});

export default router;
