/**
 * lib/blogShared.js — plain JS shared by the blog pages and scripts/prerender.js
 * (no JSX, no axios), so the build-time snapshot and the browser use the same
 * page size, image URLs and article parsing.
 */

/** Posts per /blog page: 3 rows of the 3-column grid. */
export const BLOG_PAGE_SIZE = 9;

/* Static copies of the blog API written by prerender.js into dist/, served by
   Vercel's CDN in ~0.1 s — used when moving between pages inside the app,
   where there's no data embedded in the HTML. Same shapes as the API. */
export const blogListJsonPath = (page) => `/blog-data/page-${page}.json`;
export const blogPostJsonPath = (slug) => `/blog-data/posts/${encodeURIComponent(slug)}.json`;

/**
 * Build-time data for a prerendered page: window[globalName] while
 * prerender.js renders it, the <script id=scriptId> it embeds in the browser.
 * Returns null when absent or when `matches` rejects it.
 */
export function readPreloaded(globalName, scriptId, matches = () => true) {
  const fromWindow = typeof window !== 'undefined' ? window[globalName] : null;
  if (fromWindow && matches(fromWindow)) return fromWindow;
  if (typeof document !== 'undefined') {
    const el = document.getElementById(scriptId);
    if (el) {
      try {
        const data = JSON.parse(el.textContent);
        if (data && matches(data)) return data;
      } catch { /* fall back to the API */ }
    }
  }
  return null;
}

/* ── Cloudinary images ─────────────────────────────────────── */

function isPlainCloudinary(url) {
  // Already-transformed or external URLs are used as they are.
  return url.includes('res.cloudinary.com') && !/\/upload\/[a-z]{1,3}_/.test(url);
}

function withTransform(url, transform) {
  return url.replace('/upload/', `/upload/${transform}/`);
}

/**
 * { src, srcSet? } for a cover image. `crop` fills an exact 3:2 box around the
 * subject (cards); without it the image keeps its own shape (article cover).
 */
export function coverSources(url, { widths, fallbackWidth, crop = false }) {
  if (!url || typeof url !== 'string') return null;
  const src = url.trim();
  if (!isPlainCloudinary(src)) return { src };
  const t = (w) => `f_auto,q_auto,${crop ? 'c_fill,g_auto,ar_3:2' : 'c_limit'},w_${w}`;
  return {
    src: withTransform(src, t(fallbackWidth)),
    srcSet: widths.map((w) => `${withTransform(src, t(w))} ${w}w`).join(', '),
  };
}

/* ── Article HTML: heading ids, table of contents, FAQ ─────── */

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d',
  ndash: '\u2013', mdash: '\u2014', hellip: '\u2026',
};

function decodeEntities(str) {
  return str.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

const textOf = (html) => decodeEntities(html.replace(/<[^>]+>/g, ''));

const headingId = (text, index) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `h-${index}`;

const isFaqQuestion = (text) => text.trim().startsWith('Q:');

/** h2/h3 ids (from their text), the TOC, and the "Q:" FAQ pairs. */
function addHeadingIds(htmlContent) {
  const toc = [];
  const faqs = [];
  let index = 0;

  const html = htmlContent.replace(/<(h[23])\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi, (whole, tag, attrs, inner, offset) => {
    const text = textOf(inner);
    const id = headingId(text, index++);
    const level = parseInt(tag[1], 10);
    toc.push({ id, text, level, faq: level === 3 && isFaqQuestion(text) });

    if (level === 3 && isFaqQuestion(text)) {
      const rest = htmlContent.slice(offset + whole.length);
      const stop = rest.search(/<h[23]\b/i);
      const answer = (stop === -1 ? rest : rest.slice(0, stop)).match(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/i);
      if (answer) {
        faqs.push({ question: text.replace(/^Q:\s*/, '').trim(), answer: textOf(answer[1]).trim() });
      }
    }

    const otherAttrs = attrs.replace(/\s+id\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, '');
    return `<${tag} id="${id}"${otherAttrs}>${inner}</${tag}>`;
  });

  return { html, toc, faqs };
}

/* Quote cards. Posts write a Quran ayah as a <blockquote> whose first <p> is
   the Arabic, then the translation, then the reference ("— Surah Al-Mulk,
   67:1"); a hadith or other quote as the text, then a "— source" line. */

const ARABIC = /[؀-ۿ]/;
const SOURCE_HINT = /\b(surah|hadith|reported|narrated|graded|classified|referenced|tirmidhi|bukhari|muslim|nasa'?i|dawud|majah|hakim|tabarani|tafsir)\b|\d+[:/]\d+/i;

// A grade counts only when it isn't part of a book's name ("Sahih Muslim",
// "Sahih Al-Targheeb"). Where scholars differ ("Hasan Sahih", "Gharib …;
// Hasan …; weak …") no badge is shown — never claim a grade the source doesn't.
const GRADE = /\b(sahih|hasan|da['’]?if|weak|gharib)\b(?!\s+(?:al[-\s'’]|muslim|bukhari|ibn\b|targheeb|jami|abi\b|sunan))/gi;
const GRADE_LABEL = { sahih: 'Sahih', hasan: 'Hasan', daif: "Da'if", gharib: 'Gharib' };

function gradeOf(sourceText) {
  const found = new Set();
  for (const [, word] of sourceText.matchAll(GRADE)) {
    const g = word.toLowerCase();
    found.add(g.startsWith('da') || g === 'weak' ? 'daif' : g);
  }
  return found.size === 1 ? [...found][0] : null;
}

function styleQuotes(html) {
  return html.replace(/<blockquote\b([^>]*)>([\s\S]*?)<\/blockquote\s*>/gi, (whole, attrs, inner) => {
    const paras = [...inner.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p\s*>/gi)];
    const isAyah = paras.length > 0 && ARABIC.test(textOf(paras[0][2]));
    const last = paras[paras.length - 1];
    const lastText = last ? textOf(last[2]).trim() : '';
    const hasSource = paras.length >= 2 && (isAyah || /^[—–-]/.test(lastText) || SOURCE_HINT.test(lastText));
    const grade = hasSource && !isAyah ? gradeOf(lastText) : null;

    let body = '';
    let pos = 0;
    paras.forEach((m, i) => {
      const [p, pAttrs, content] = m;
      let out = p;
      if (i === 0 && isAyah) {
        out = `<p class="ayah-arabic" lang="ar" dir="rtl"${pAttrs}>${content}</p>`;
      } else if (i === paras.length - 1 && hasSource) {
        const badge = grade ? `<span class="quote-grade quote-grade--${grade}">${GRADE_LABEL[grade]}</span> ` : '';
        out = `<p class="quote-source"${pAttrs}>${badge}${content}</p>`;
      }
      body += inner.slice(pos, m.index) + out;
      pos = m.index + p.length;
    });
    body += inner.slice(pos);

    return `<blockquote class="${isAyah ? 'ayah-card' : 'quote-card'}"${attrs}>${body}</blockquote>`;
  });
}

/* FAQ: each "Q:" h3 and its answer (up to the next heading or <hr>) becomes a
   <details> accordion — the first one open. The h3 keeps its id. */
function faqAccordions(html) {
  let n = 0;
  return html.replace(/(<h3\b[^>]*>([\s\S]*?)<\/h3\s*>)([\s\S]*?)(?=<h[23]\b|<hr\b|$)/gi, (whole, heading, inner, answer) => {
    if (!isFaqQuestion(textOf(inner))) return whole;
    const open = n++ === 0 ? ' open' : '';
    return `<details class="faq-item"${open}><summary>${heading}</summary><div class="faq-answer">${answer.trim()}</div></details>\n`;
  });
}

/**
 * Prepares a post's HTML for display — the same string-only steps at build
 * time (Node) and in the browser, so both produce identical markup:
 * heading ids, the TOC, the FAQ pairs (for JSON-LD), Ayah/quote cards and
 * FAQ accordions.
 */
export function processArticle(htmlContent) {
  if (!htmlContent) return { html: '', toc: [], faqs: [] };
  const { html, toc, faqs } = addHeadingIds(htmlContent);
  return { html: faqAccordions(styleQuotes(html)), toc, faqs };
}

/* ── "Read next" ───────────────────────────────────────────── */

/** Up to `count` other posts: same category first, then the newest. */
export function pickRelated(posts, current, count = 3) {
  const slug = current.slug?.trim();
  const others = posts.filter((p) => p.slug?.trim() !== slug);
  const sameCategory = others.filter((p) => current.category && p.category?.trim() === current.category.trim());
  const rest = others.filter((p) => !sameCategory.includes(p));
  return [...sameCategory, ...rest].slice(0, count);
}
