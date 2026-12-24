/**
 * scripts/prerender.js — Build-time static HTML generation for SEO using ReactDOMServer.
 *
 * This script runs after 'vite build'. It loads the Vite dev server programmatically
 * to execute 'SurahView.jsx' within the real React context tree and generates the full
 * static HTML content inside '#root' for all 114 Surah pages.
 *
 * It uses local JSON files downloaded by 'download-surahs.js' to ensure zero external
 * network dependencies during the build.
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';
// Import React ecosystem directly — Node.js handles CJS interop natively.
// Only JSX components (which need Vite's transpilation) are loaded via ssrLoadModule.
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { getSurahSeo } from '../src/data/surahSeo.js';
import { getJuzSeo } from '../src/data/juzSeo.js';
import { AYAH_PAGES, ayahDataPath, ayahPath, ayahTitle } from '../src/data/ayahIndex.js';
import { getJuzContent } from '../src/data/juz-content.js';
import { pageSeo } from '../src/data/pageSeo.js';
import { buildTasbihSchema } from '../src/data/tasbihFaqs.js';
import { buildVerseOfDaySchema } from '../src/data/verseOfDaySeo.js';
import { buildAskSchema } from '../src/data/askNoorSeo.js';
import { VOTD_LIST, votdIndexForDate } from '../src/data/verseOfDay.js';
import {
  QURAN_TOPICS, TOPICS_HUB_SEO, topicPath, buildTopicsHubSchema, buildTopicSchema,
} from '../src/data/quranTopics.js';
import { buildSurahListSchema } from '../src/data/surahListSchema.js';
import { buildJuzListSchema } from '../src/data/juzListSchema.js';
import { buildAboutSchema } from '../src/data/aboutSchema.js';
import { CITIES, getCitySeo } from '../src/data/prayerCities.js';
import { BLOG_PAGE_SIZE, blogListJsonPath, blogPostJsonPath, pickRelated } from '../src/lib/blogShared.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');
const cacheDir = path.resolve(__dirname, '../src/data/surahs');

const SITE_URL = 'https://alquranhub.org';
// Verse of the Day data built by scripts/build-verse-of-day.js (committed).
const votdDir = path.resolve(__dirname, '../public/votd');
const readTopicData = (theme) => JSON.parse(fs.readFileSync(path.join(votdDir, 'themes', `${theme}.json`), 'utf-8'));
const API_BASE = process.env.VITE_API_URL || 'https://api.alquranhub.org';

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client
      .get(url, { timeout: 15000 }, (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`Request to ${url} failed with status ${res.statusCode}`));
          return;
        }
        // Decode as a stream so multi-byte UTF-8 chars split across chunks stay intact
        res.setEncoding('utf8');
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject)
      .on('timeout', function () {
        this.destroy(new Error(`Request to ${url} timed out`));
      });
  });
}

async function fetchJsonWithRetry(url, retries = 5, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fetchJson(url);
    } catch (err) {
      if (i === retries - 1) throw err;
      const backoff = delay * Math.pow(2, i);
      console.warn(`[Retry] Fetch failed for ${url}. Retrying in ${backoff}ms... (${err.message})`);
      await new Promise((resolve) => setTimeout(resolve, backoff));
    }
  }
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectMeta(template, { title, description, url, keywords, ogType = 'website', jsonLd, robots }) {
  let html = template;

  html = html.replace(/<title(?:[^>]*)?>[\s\S]*?<\/title>/, `<title data-rh="true">${escapeAttr(title)}</title>`);

  // Optional robots directive (e.g. "noindex, follow" for Privacy Policy).
  // Must be baked into the *static* HTML, not left to client-side Helmet —
  // Google's first-wave crawl reads this pass, so a noindex that only shows
  // up after JS renders risks the page getting indexed before it's ever seen.
  if (robots) {
    if (html.includes('name="robots"')) {
      html = html.replace(/<meta\s+(?:data-rh="true"\s+)?name="robots"[\s\S]*?\/>/, `<meta data-rh="true" name="robots" content="${escapeAttr(robots)}" />`);
    } else {
      html = html.replace('</head>', `  <meta data-rh="true" name="robots" content="${escapeAttr(robots)}" />\n</head>`);
    }
  }

  html = html.replace(
    /<meta\s+(?:data-rh="true"\s+)?name="description"[\s\S]*?\/>/,
    `<meta data-rh="true" name="description" content="${escapeAttr(description)}" />`
  );

  if (keywords) {
    html = html.replace(
      /<meta\s+(?:data-rh="true"\s+)?name="keywords"[\s\S]*?\/>/,
      `<meta data-rh="true" name="keywords" content="${escapeAttr(keywords)}" />`
    );
  }

  html = html.replace(
    /<meta\s+(?:data-rh="true"\s+)?property="og:title"[\s\S]*?\/>/,
    `<meta data-rh="true" property="og:title" content="${escapeAttr(title)}" />`
  );
  html = html.replace(
    /<meta\s+(?:data-rh="true"\s+)?property="og:description"[\s\S]*?\/>/,
    `<meta data-rh="true" property="og:description" content="${escapeAttr(description)}" />`
  );
  html = html.replace(
    /<meta\s+(?:data-rh="true"\s+)?property="og:url"[\s\S]*?\/>/,
    `<meta data-rh="true" property="og:url" content="${escapeAttr(url)}" />`
  );
  html = html.replace(
    /<meta\s+(?:data-rh="true"\s+)?property="og:type"[\s\S]*?\/>/,
    `<meta data-rh="true" property="og:type" content="${escapeAttr(ogType)}" />`
  );

  if (html.includes('rel="canonical"')) {
    html = html.replace(/<link\s+(?:data-rh="true"\s+)?rel="canonical"[\s\S]*?\/>/, `<link data-rh="true" rel="canonical" href="${escapeAttr(url)}" />`);
  } else {
    html = html.replace('</head>', `  <link data-rh="true" rel="canonical" href="${escapeAttr(url)}" />\n</head>`);
  }

  // Optional structured data (e.g. FAQPage) for static (meta-only) pages —
  // needed so it's present in the *initial* HTML rather than only appearing
  // once client-side Helmet runs (see the tasbih FAQ prerendering note below).
  // data-rh="true" matters here: it's the exact attribute react-helmet-async
  // stamps on tags it renders (confirmed against this app's own SSR'd Surah
  // pages' JSON-LD output), which is how it recognizes and REPLACES this tag
  // on hydration instead of leaving it in place and appending a duplicate —
  // without it, TasbihPage.jsx's own <Helmet> FAQ schema showed up as a
  // second, identical FAQPage block alongside this one.
  if (jsonLd) {
    html = html.replace('</head>', `  <script data-rh="true" type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n</head>`);
  }

  return html;
}

function injectHelmet(template, helmet) {
  let html = template;

  const titleHtml = helmet.title.toString();
  if (titleHtml) {
    html = html.replace(/<title(?:[^>]*)?>[\s\S]*?<\/title>/, titleHtml);
  }

  const linkHtml = helmet.link.toString();
  if (linkHtml) {
    if (html.includes('rel="canonical"')) {
      html = html.replace(/<link\s+(?:data-rh="true"\s+)?rel="canonical"[\s\S]*?\/>/g, '');
    }
    html = html.replace('</head>', `  ${linkHtml}\n</head>`);
  }

  const metaHtml = helmet.meta.toString();
  if (metaHtml) {
    // Drop the template's copy of every meta tag Helmet emits (the full App's
    // <Helmet> also sets keywords, og:site_name, og:image, …), so none is duplicated.
    for (const [, attr, key] of metaHtml.matchAll(/<meta[^>]*?\b(name|property)="([^"]+)"/g)) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp(`<meta\\s+(?:data-rh="true"\\s+)?${attr}="${escaped}"[^>]*?\\/>\\s*`, 'g'), '');
    }

    html = html.replace('</head>', () => `  ${metaHtml}\n</head>`);
  }

  const scriptHtml = helmet.script.toString();
  if (scriptHtml) {
    html = html.replace('</head>', `  ${scriptHtml}\n</head>`);
  }

  return html;
}

// Surah summaries (number, englishName, nameTranslation, …) from the committed
// src/data/surahs/*.json cache, in Quran order. Exits if any of the 114 are missing,
// so the /surah ItemList can never ship incomplete.
function readCachedSurahList() {
  const list = fs.readdirSync(cacheDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const content = JSON.parse(fs.readFileSync(path.join(cacheDir, f), 'utf-8'));
      return {
        number: content.surahNumber,
        englishName: content.surahName,
        name: content.arabicName,
        nameTranslation: content.nameTranslation,
        versesCount: content.versesCount,
        revelation: content.revelation,
      };
    })
    .sort((a, b) => a.number - b.number);
  if (list.length !== 114) {
    console.error(`❌ Expected 114 cached Surahs in ${cacheDir}, found ${list.length}.`);
    process.exit(1);
  }
  return list;
}

// <link> tags for a lazy page chunk (and every chunk it statically imports),
// from Vite's build manifest:
//  - its CSS: prerendered pages paint their markup before the JS loads the lazy
//    chunk, so without these the page is unstyled until then — e.g. the
//    breadcrumb chevron SVG flashed at full width.
//  - its JS as modulepreload: main.jsx waits for the landing page's chunk before
//    the first render, so it should download alongside the main bundle rather
//    than after it.
// Files the template already links (the main entry) are skipped. The hrefs match
// what Vite's preloader looks for, so it won't load them a second time.
function lazyPageHeadLinks(manifest, entry, template) {
  const css = new Set();
  const js = new Set();
  const seen = new Set();
  const visit = (key) => {
    if (seen.has(key) || !manifest[key]) return;
    seen.add(key);
    js.add(manifest[key].file);
    (manifest[key].css || []).forEach((file) => css.add(file));
    (manifest[key].imports || []).forEach(visit);
  };
  visit(entry);
  if (!seen.has(entry)) {
    console.error(`❌ ${entry} not found in the Vite manifest.`);
    process.exit(1);
  }
  const notInTemplate = (file) => !template.includes(`/${file}"`);
  return [
    ...[...css].filter(notInTemplate).map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`),
    ...[...js].filter(notInTemplate).map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`),
  ].join('\n  ');
}

// Routes written by writeRoute (meta-only, empty #root) — they get their lazy
// page's <link>s once App.jsx's route table is loaded (see linkLazyPages below).
const writtenRoutes = [];

function writeRoute(template, route, meta) {
  const html = injectMeta(template, { ...meta, url: `${SITE_URL}${route}` });
  const routeDir = path.join(distPath, route);
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, 'index.html'), html);
  writtenRoutes.push(route);
}

const staticPages = Object.values(pageSeo)
  .filter((page) => page.path !== '/')
  .map((page) => ({ route: page.path, ...page }));

// Stub browser globals for Node SSR execution
if (typeof globalThis.window === 'undefined') {
  Object.defineProperty(globalThis, 'window', {
    value: {
      innerWidth: 1024,
      location: { href: 'http://localhost/', origin: 'http://localhost', hostname: 'localhost', protocol: 'http:', pathname: '/' },
      addEventListener: () => {},
      removeEventListener: () => {},
      matchMedia: () => ({ matches: false, addListener: () => {}, removeListener: () => {} }),
      __PRELOADED_SURAH_DATA__: undefined,
    },
    writable: true,
    configurable: true,
  });
} else {
  // Polyfill missing properties
  globalThis.window.innerWidth = globalThis.window.innerWidth ?? 1024;
  globalThis.window.addEventListener = globalThis.window.addEventListener ?? (() => {});
  globalThis.window.matchMedia = globalThis.window.matchMedia ?? (() => ({ matches: false, addListener: () => {}, removeListener: () => {} }));
  if (!globalThis.window.location) {
    globalThis.window.location = { href: 'http://localhost/', origin: 'http://localhost', hostname: 'localhost', protocol: 'http:', pathname: '/' };
  }
}

if (typeof globalThis.document === 'undefined') {
  Object.defineProperty(globalThis, 'document', {
    value: {
      addEventListener: () => {},
      removeEventListener: () => {},
      getElementById: (id) => null,
      createElement: () => ({ setAttribute: () => {}, style: {} }),
    },
    writable: true,
    configurable: true,
  });
}

Object.defineProperty(globalThis, 'navigator', {
  value: { userAgent: 'node' },
  writable: true,
  configurable: true,
});

// Force-override localStorage & sessionStorage.
// Node.js v22+ ships experimental Web Storage that requires --localstorage-file.
// Without the flag it exists but is broken, so we always replace it with a working stub.
const _localStorageStore = {};
const _localStorageStub = {
  getItem(key) { return Object.prototype.hasOwnProperty.call(_localStorageStore, key) ? _localStorageStore[key] : null; },
  setItem(key, val) { _localStorageStore[key] = String(val); },
  removeItem(key) { delete _localStorageStore[key]; },
  clear() { Object.keys(_localStorageStore).forEach(k => delete _localStorageStore[k]); },
  get length() { return Object.keys(_localStorageStore).length; },
  key(n) { return Object.keys(_localStorageStore)[n] ?? null; },
};
try {
  Object.defineProperty(globalThis, 'localStorage', { value: _localStorageStub, writable: true, configurable: true });
} catch (e) {
  globalThis.localStorage = _localStorageStub;
}
try {
  Object.defineProperty(globalThis, 'sessionStorage', { value: _localStorageStub, writable: true, configurable: true });
} catch (e) {
  globalThis.sessionStorage = _localStorageStub;
}


if (typeof globalThis.Audio === 'undefined') {
  globalThis.Audio = class {
    addEventListener() {}
    removeEventListener() {}
    pause() {}
    play() { return Promise.resolve(); }
  };
}

if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 16);
}
if (typeof globalThis.cancelAnimationFrame === 'undefined') {
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
}

async function run() {
  if (!fs.existsSync(distPath)) {
    console.error('dist folder not found. Run vite build first.');
    process.exit(1);
  }

  const template = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');

  const manifestPath = path.join(distPath, '.vite', 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error('❌ dist/.vite/manifest.json not found. Is build.manifest enabled in vite.config.js?');
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  // Only needed at build time — don't deploy it.
  fs.rmSync(path.join(distPath, '.vite'), { recursive: true, force: true });

  console.log('Syncing homepage meta with pageSeo.js...');
  const homeHtml = injectMeta(template, { ...pageSeo.home, url: `${SITE_URL}${pageSeo.home.path}` });
  fs.writeFileSync(path.join(distPath, 'index.html'), homeHtml);

  console.log('Prerendering static pages...');
  for (const page of staticPages) {
    // Tasbih is the only static page with an on-page FAQ section (see
    // TasbihPage.jsx + data/tasbihFaqs.js) — bake its schema graph (FAQPage,
    // WebApplication, WebPage, BreadcrumbList) into the static HTML too, same
    // reasoning as everywhere else jsonLd is used here.
    // /surah gets its CollectionPage + ItemList graph (see data/surahListSchema.js),
    // built from the committed Surah cache so it doesn't depend on the API; /juz
    // gets the equivalent graph from data/juzListSchema.js (static, 1-30).
    const jsonLd = page.route === '/tasbih'
      ? buildTasbihSchema(`${SITE_URL}${page.route}`, page)
      : page.route === pageSeo.verseOfDay.path
        ? buildVerseOfDaySchema(`${SITE_URL}${page.route}`, page)
      : page.route === pageSeo.ask.path
        ? buildAskSchema(`${SITE_URL}${page.route}`, page)
      : page.route === pageSeo.surahList.path
        ? buildSurahListSchema(readCachedSurahList())
        : page.route === pageSeo.about.path
          ? buildAboutSchema()
        : page.route === pageSeo.juzList.path
          ? buildJuzListSchema()
          : undefined;
    // Privacy Policy + Terms: dofollow (links still pass value/get crawled)
    // but noindex (legal boilerplate pages shouldn't compete for search
    // rankings) — matches each page's own runtime <Helmet> tag.
    const NOINDEX_ROUTES = new Set(['/privacy-policy', '/terms-and-conditions']);
    const robots = NOINDEX_ROUTES.has(page.route) ? 'noindex, follow' : undefined;
    writeRoute(template, page.route, { ...page, jsonLd, robots });
  }

  // Prayer-times city pages had no file of their own: they were served the
  // app shell, i.e. the homepage's title and a canonical pointing at the
  // homepage, so Google treated all of them as duplicates of "/". Meta here;
  // the full snapshots are rendered further down.
  console.log(`Prerendering ${CITIES.length} prayer-times city pages (meta)...`);
  for (const city of CITIES) {
    writeRoute(template, `/prayer-times/${city.slug}`, getCitySeo(city));
  }

  // Meta + lazy-chunk links here; the full snapshots are rendered further down.
  console.log('Prerendering Juz pages (1-30)...');
  for (let juzNum = 1; juzNum <= 30; juzNum++) {
    const juzSeoData = getJuzSeo(juzNum);
    writeRoute(template, `/juz/${juzNum}`, {
      title: juzSeoData.title,
      description: juzSeoData.description,
      ogType: 'website',
    });
  }

  // Single ayah pages (/surah/<slug>/<ayah>), from the files that
  // scripts/build-ayah-pages.js wrote. Meta here, full snapshots further down.
  const ayahPages = Object.entries(AYAH_PAGES).flatMap(([surah, { ayahs }]) => ayahs.map(({ number }) => ({
    route: ayahPath(Number(surah), number),
    data: JSON.parse(fs.readFileSync(path.join(distPath, ayahDataPath(surah, number)), 'utf-8')),
  })));
  console.log(`Prerendering ${ayahPages.length} ayah pages (meta)...`);
  for (const { route, data } of ayahPages) {
    writeRoute(template, route, { title: ayahTitle(data), description: data.description });
  }

  // Quran Verses by Topic: hub + one page per topic. Meta here; the full
  // snapshots (every verse in the HTML) are rendered further down.
  console.log(`Prerendering /quran-verses + ${QURAN_TOPICS.length} topic pages (meta)...`);
  const topicCounts = VOTD_LIST.reduce((acc, e) => ({ ...acc, [e.theme]: (acc[e.theme] || 0) + 1 }), {});
  writeRoute(template, TOPICS_HUB_SEO.path, {
    title: TOPICS_HUB_SEO.title,
    description: TOPICS_HUB_SEO.description,
    keywords: TOPICS_HUB_SEO.keywords,
    jsonLd: buildTopicsHubSchema(topicCounts),
  });
  for (const topic of QURAN_TOPICS) {
    const { entries } = readTopicData(topic.theme);
    writeRoute(template, topicPath(topic), {
      title: topic.title,
      description: topic.description,
      keywords: topic.keywords,
      jsonLd: buildTopicSchema(topic, entries.map(({ ref, surahName }) => ({ ref, surahName }))),
    });
  }

  // Blog posts previously had NO prerendering at all (unlike Surah/Juz above),
  // so Googlebot's crawl could catch BlogPost.jsx's loading-skeleton Helmet
  // ("Blog Article | Al-Quran Hub" / generic description) or even the raw
  // index.html defaults, before the client-side data fetch + Helmet update
  // finished — this is exactly what showed up as wrong titles/descriptions
  // in Google search results. Meta-only injection (same approach as the Juz
  // pages above, not a full ReactDOMServer render like Surah pages) is enough
  // to fix that: it guarantees the *initial* HTML already has the real
  // per-post title/description, independent of how long the client-side
  // fetch takes.
  console.log('Prerendering blog post pages...');
  // Kept for the full snapshots of /blog and each post further down.
  const blogPosts = [];
  let blogListPage1 = null;
  try {
    // Exactly what BlogArchive requests for page 1, so it can use it as-is.
    blogListPage1 = await fetchJsonWithRetry(`${API_BASE}/api/blogs?page=1&limit=${BLOG_PAGE_SIZE}`);
    let allBlogs = [];
    let page = 1;
    while (true) {
      const res = await fetchJsonWithRetry(`${API_BASE}/api/blogs?page=${page}&limit=50`);
      allBlogs = allBlogs.concat(res.blogs || []);
      if (page >= (res.totalPages || 1)) break;
      page++;
    }

    console.log(`Found ${allBlogs.length} published blog posts.`);
    let blogPrerenderFailures = 0;
    for (const b of allBlogs) {
      try {
        const full = await fetchJsonWithRetry(`${API_BASE}/api/blogs/${b.slug}`);
        blogPosts.push(full);
        writeRoute(template, `/blog/${full.slug}`, {
          title: `${full.meta_title || full.title} | Al-Quran Hub Blog`,
          description: full.meta_description || full.excerpt || '',
          ogType: 'article',
        });
      } catch (err) {
        blogPrerenderFailures++;
        console.error(`❌ Failed to prerender blog "${b.slug}": ${err.message}`);
      }
    }
    if (blogPrerenderFailures > 0) {
      console.error(`❌ ${blogPrerenderFailures}/${allBlogs.length} blog posts failed to prerender.`);
      process.exit(1);
    }

    // Each post's "Read next" cards (list-sized entries, not full posts), so
    // they're in its HTML and static JSON too.
    for (const post of blogPosts) post.related = pickRelated(allBlogs, post);

    // Static JSON copies of every /blog page and post (see blogShared.js), so
    // in-app navigation gets them from the CDN instead of waiting on the API.
    const writeJson = (urlPath, data) => {
      const file = path.join(distPath, decodeURIComponent(urlPath));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(data));
    };
    const listPages = Math.max(1, blogListPage1.totalPages || 1);
    writeJson(blogListJsonPath(1), blogListPage1);
    for (let p = 2; p <= listPages; p++) {
      writeJson(blogListJsonPath(p), await fetchJsonWithRetry(`${API_BASE}/api/blogs?page=${p}&limit=${BLOG_PAGE_SIZE}`));
    }
    for (const post of blogPosts) writeJson(blogPostJsonPath(post.slug), post);
    console.log(`Wrote ${listPages} blog list + ${blogPosts.length} post JSON files to /blog-data.`);
  } catch (err) {
    console.error(`❌ Could not fetch blog list from ${API_BASE}/api/blogs: ${err.message}`);
    process.exit(1);
  }

  // Programmatic Vite Dev Server to resolve JSX components via SSR transform
  console.log('Starting programmatic Vite Server for JSX SSR transform...');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    root: path.resolve(__dirname, '..'),
    // Prerender only uses ssrLoadModule, so the browser dependency optimizer has
    // nothing to do here. Left on, it scans and re-bundles in the background and
    // could reload modules mid-render: the first run after a code change
    // sometimes failed with "Cannot read properties of null (reading 'useState')".
    optimizeDeps: { noDiscovery: true, include: [] },
    ssr: {
      // Externalize React ecosystem so Node loads them natively (avoids CJS/ESM issues)
      external: ['react', 'react-dom', 'react-dom/server', 'react-router-dom', 'react-helmet-async', 'axios'],
    },
  });

  console.log('Loading JSX page and context components via Vite SSR...');
  // Load contexts — Vite transforms the JSX/CSS imports
  const { ThemeProvider } = await vite.ssrLoadModule('/src/context/ThemeContext.jsx');
  const { BookmarkProvider } = await vite.ssrLoadModule('/src/context/BookmarkContext.jsx');
  const { AudioProvider } = await vite.ssrLoadModule('/src/context/AudioContext.jsx');
  const { QariProvider } = await vite.ssrLoadModule('/src/context/QariContext.jsx');
  const { default: App, preloadRoute, findRoute, getRoutePreload } = await vite.ssrLoadModule('/src/App.jsx');

  console.log('Linking lazy page chunks into prerendered routes...');
  for (const route of writtenRoutes) {
    const lazyRoute = findRoute(route);
    if (!lazyRoute) continue;
    const file = path.join(distPath, route, 'index.html');
    const links = lazyPageHeadLinks(manifest, lazyRoute.src, template);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf-8').replace('</head>', () => `  ${links}\n</head>`));
  }

  // Full App (Navbar, page, Footer) at `url`, inside the same provider tree as main.jsx.
  const renderAppAt = (url, helmetContext) => ReactDOMServer.renderToString(
    React.createElement(MemoryRouter, { initialEntries: [url] },
      React.createElement(HelmetProvider, { context: helmetContext },
        React.createElement(ThemeProvider, null,
          React.createElement(QariProvider, null,
            React.createElement(BookmarkProvider, null,
              React.createElement(AudioProvider, null,
                React.createElement(App)
              )
            )
          )
        )
      )
    )
  );

  // Homepage snapshot — the full App shell (Navbar, hero, Footer) rendered at "/"
  // and baked into dist/index.html, so mobile paints the hero from HTML + CSS
  // instead of waiting on the JS bundle (Home was fully client-rendered before,
  // which is what made mobile FCP/LCP slow). main.jsx sees data-prerender=
  // "snapshot" and createRoot()s over it rather than hydrating, since
  // localStorage-driven UI (streak, bookmarks, theme) can't match a build-time
  // render. Lazy components render their Suspense fallbacks here.
  console.log('Prerendering homepage snapshot...');
  {
    const homeHelmetContext = {};
    let homeAppHtml = '';
    try {
      homeAppHtml = renderAppAt('/', homeHelmetContext);
    } catch (renderErr) {
      console.error('❌ Failed to SSR render homepage snapshot:', renderErr);
      await vite.close();
      process.exit(1);
    }
    if (!homeAppHtml.includes('hero-bismillah')) {
      console.error('❌ Homepage snapshot is missing the hero — refusing to ship it.');
      await vite.close();
      process.exit(1);
    }
    const indexPath = path.join(distPath, 'index.html');
    const shellHtml = fs.readFileSync(indexPath, 'utf-8');
    // Empty-root copy for vercel.json's app-shell rewrites — routes without
    // their own prerendered file (other spellings of /surah/…, posts published
    // after this build, /profile) must not flash the homepage snapshot or serve
    // it to crawlers. Without the homepage's canonical, too: each page's own
    // <Helmet> sets the right one, and until then none beats one pointing at "/".
    const appShellHtml = shellHtml.replace(/\s*<link\s+(?:data-rh="true"\s+)?rel="canonical"[^>]*\/>/, '');
    if (appShellHtml.includes('rel="canonical"')) {
      console.error('❌ Could not remove the homepage canonical from app-shell.html.');
      await vite.close();
      process.exit(1);
    }
    fs.writeFileSync(path.join(distPath, 'app-shell.html'), appShellHtml);
    // Home's JSON-LD (WebSite/Organization/WebPage/Person) lives in its <Helmet>,
    // so bake those script tags into the initial HTML for crawlers. Title/meta/
    // canonical are already set by injectMeta above. Helmet renders them with
    // data-rh="true", so the client-side Helmet replaces rather than duplicates them.
    const homeScriptHtml = homeHelmetContext.helmet?.script.toString() || '';
    if (!homeScriptHtml.includes('application/ld+json')) {
      console.error('❌ Homepage snapshot is missing its JSON-LD — refusing to ship it.');
      await vite.close();
      process.exit(1);
    }
    const indexHtml = shellHtml
      .replace('</head>', () => `  ${homeScriptHtml}\n</head>`)
      .replace('<div id="root"></div>', () => `<div id="root" data-prerender="snapshot">${homeAppHtml}</div>`);
    fs.writeFileSync(indexPath, indexHtml);

    // dist/404.html — Vercel serves it, with a real 404 status, for every URL
    // that matches no file and no rewrite. It used to be a bare "404" page, and
    // unknown URLs got the app shell with a 200 instead (soft 404s). Now it is
    // the site's own Not Found page (Navbar, links back into the site, Footer),
    // marked noindex and without a canonical.
    console.log('Prerendering 404 page...');
    const notFoundPath = '/404';
    await getRoutePreload(notFoundPath)();
    let notFoundAppHtml = '';
    try {
      notFoundAppHtml = renderAppAt(notFoundPath, {});
    } catch (renderErr) {
      console.error('❌ Failed to SSR render the 404 page:', renderErr);
      await vite.close();
      process.exit(1);
    }
    // The pill showing the requested path would read "/404" until the JS runs;
    // the client renders it with the real path.
    notFoundAppHtml = notFoundAppHtml.replace(/<div class="not-found-url-pill"[^>]*>[\s\S]*?<\/div>/, '');
    if (!notFoundAppHtml.includes('not-found-code')) {
      console.error('❌ 404 snapshot is missing the Not Found page — refusing to ship it.');
      await vite.close();
      process.exit(1);
    }
    const notFoundHtml = injectMeta(appShellHtml, {
      title: '404 — Page Not Found | Al-Quran Hub',
      description: "The page you're looking for doesn't exist. Read the Quran, find prayer times or browse all 114 Surahs on Al-Quran Hub.",
      url: SITE_URL,
      robots: 'noindex, follow',
    })
      .replace(/\s*<link\s+(?:data-rh="true"\s+)?rel="canonical"[^>]*\/>/, '')
      .replace('</head>', () => `  ${lazyPageHeadLinks(manifest, 'src/pages/NotFound.jsx', template)}\n</head>`)
      .replace('<div id="root"></div>', () => `<div id="root" data-prerender="snapshot">${notFoundAppHtml}</div>`);
    if (notFoundHtml.includes('rel="canonical"') || !notFoundHtml.includes('noindex')) {
      console.error('❌ 404 page must be noindex and have no canonical.');
      await vite.close();
      process.exit(1);
    }
    fs.writeFileSync(path.join(distPath, '404.html'), notFoundHtml);
  }

  // /surah snapshot — same approach as the homepage, so the intro text and all
  // 114 Surah links are in the initial HTML. SurahList is lazy, so it's preloaded
  // first (otherwise this render would only contain <PageLoader />), and the
  // Surah list is embedded as #preloaded-surah-list so the client's first render
  // matches without waiting on the API. Title/meta/canonical/JSON-LD were already
  // written into dist/surah/index.html by writeRoute above.
  console.log('Prerendering /surah snapshot...');
  {
    const surahListPath = pageSeo.surahList.path;
    const surahList = readCachedSurahList();
    let surahListHtml = '';
    try {
      await preloadRoute[surahListPath]();
      globalThis.window.__PRELOADED_SURAH_LIST__ = surahList;
      surahListHtml = renderAppAt(surahListPath, {});
    } catch (renderErr) {
      console.error('❌ Failed to SSR render /surah snapshot:', renderErr);
      await vite.close();
      process.exit(1);
    } finally {
      delete globalThis.window.__PRELOADED_SURAH_LIST__;
    }
    const linkCount = (surahListHtml.match(/class="surah-card card"/g) || []).length;
    if (!surahListHtml.includes('sl-intro') || linkCount !== 114) {
      console.error(`❌ /surah snapshot is incomplete (intro: ${surahListHtml.includes('sl-intro')}, Surah cards: ${linkCount}/114) — refusing to ship it.`);
      await vite.close();
      process.exit(1);
    }
    const surahListFile = path.join(distPath, surahListPath, 'index.html');
    // `<` escaped so the embedded JSON can never close its <script> early.
    const preloadedJson = JSON.stringify(surahList).replace(/</g, '\\u003c');
    // (Its lazy page <link>s were added by the linking pass above.)
    const surahListPage = fs.readFileSync(surahListFile, 'utf-8')
      .replace('</head>', () => `  <script id="preloaded-surah-list" type="application/json">${preloadedJson}</script>\n</head>`)
      .replace('<div id="root"></div>', () => `<div id="root" data-prerender="snapshot">${surahListHtml}</div>`);
    if (!surahListPage.includes('data-prerender="snapshot"')) {
      console.error('❌ Could not find an empty #root in dist/surah/index.html.');
      await vite.close();
      process.exit(1);
    }
    fs.writeFileSync(surahListFile, surahListPage);
  }

  // Snapshot of a page whose meta writeRoute already wrote: render the full App
  // at `route` (lazy page preloaded first), optionally with build-time data in
  // window[globalName] (embedded as <script id=scriptId> for the client), check
  // it, and bake it into #root. Same approach as /surah above.
  // withHelmet: also bake the page's own <Helmet> tags (meta, JSON-LD) into
  // <head>, as the Surah pages do, for tags writeRoute can't know about.
  const writeSnapshot = async ({ route, pattern, globalName, scriptId, data, check, withHelmet = false }) => {
    let appHtml = '';
    const helmetContext = {};
    try {
      await preloadRoute[pattern || route]();
      if (globalName) globalThis.window[globalName] = data;
      appHtml = renderAppAt(route, helmetContext);
    } catch (renderErr) {
      console.error(`❌ Failed to SSR render ${route} snapshot:`, renderErr);
      await vite.close();
      process.exit(1);
    } finally {
      if (globalName) delete globalThis.window[globalName];
    }
    const problem = appHtml.includes('class="spinner"') ? 'it shows a loading spinner' : check(appHtml);
    if (problem) {
      console.error(`❌ ${route} snapshot is incomplete (${problem}) — refusing to ship it.`);
      await vite.close();
      process.exit(1);
    }
    const file = path.join(distPath, route, 'index.html');
    let page = fs.readFileSync(file, 'utf-8');
    if (globalName) {
      // `<` escaped so the embedded JSON can never close its <script> early.
      const json = JSON.stringify(data).replace(/</g, '\\u003c');
      page = page.replace('</head>', () => `  <script id="${scriptId}" type="application/json">${json}</script>\n</head>`);
    }
    page = page.replace('<div id="root"></div>', () => `<div id="root" data-prerender="snapshot">${appHtml}</div>`);
    if (withHelmet) page = injectHelmet(page, helmetContext.helmet);
    if (!page.includes('data-prerender="snapshot"')) {
      console.error(`❌ Could not find an empty #root in dist${route}/index.html.`);
      await vite.close();
      process.exit(1);
    }
    fs.writeFileSync(file, page);
  };
  const countH1 = (html) => (html.match(/<h1[\s>]/g) || []).length;
  const hasArabic = (html) => /[\u0600-\u06FF]/.test(html);
  // Text as React's SSR writes it: names like "Al-An'aam" come out as
  // "Al-An&#x27;aam", so a raw includes() would miss them.
  const asReactText = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

  // /verse-of-the-day — the build day's verse (the card renders "today" from
  // the clock, same as here). In the browser the visitor's own today's verse
  // takes over; the embedded data is used only when it is still today for them.
  console.log('Prerendering /verse-of-the-day snapshot...');
  {
    const votdIndex = votdIndexForDate(new Date());
    const votd = JSON.parse(fs.readFileSync(path.join(votdDir, `${votdIndex}.json`), 'utf-8'));
    await writeSnapshot({
      route: pageSeo.verseOfDay.path,
      globalName: '__PRELOADED_VOTD__',
      scriptId: 'preloaded-votd',
      data: votd,
      check: (html) => {
        if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
        if (!hasArabic(html) || !html.includes(asReactText(votd.surahName))) return 'no verse text';
        if (!html.includes('Frequently Asked Questions')) return 'no FAQ';
        return null;
      },
    });
  }

  console.log(`Prerendering /quran-verses + ${QURAN_TOPICS.length} topic snapshots...`);
  await writeSnapshot({
    route: TOPICS_HUB_SEO.path,
    check: (html) => {
      const cards = (html.match(/class="qt-hub-card"/g) || []).length;
      if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
      return cards === QURAN_TOPICS.length ? null : `${cards}/${QURAN_TOPICS.length} topic cards`;
    },
  });
  for (const topic of QURAN_TOPICS) {
    const data = readTopicData(topic.theme);
    await writeSnapshot({
      route: topicPath(topic),
      pattern: '/quran-verses/:topic',
      globalName: '__PRELOADED_QURAN_TOPIC__',
      scriptId: 'preloaded-quran-topic',
      data,
      check: (html) => {
        const cards = (html.match(/class="qt-card"/g) || []).length;
        if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
        if (!hasArabic(html)) return 'no Arabic text';
        return cards === data.entries.length ? null : `${cards}/${data.entries.length} verses`;
      },
    });
  }

  console.log(`Prerendering ${ayahPages.length} ayah snapshots...`);
  for (const { route, data } of ayahPages) {
    await writeSnapshot({
      route,
      pattern: '/surah/:id/:ayah',
      globalName: '__PRELOADED_AYAH__',
      scriptId: 'preloaded-ayah',
      data,
      withHelmet: true,
      check: (html) => {
        if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
        if (!html.includes(data.arabic) || !html.includes(data.urduTranslation)) return 'no verse text';
        const words = (html.match(/class="ay-word"/g) || []).length;
        if (words !== data.words.length) return `${words}/${data.words.length} words`;
        const faqs = (html.match(/class="surah-faq__question"/g) || []).length;
        return faqs === data.faqs.length ? null : `${faqs}/${data.faqs.length} FAQs`;
      },
    });
  }

  // Juz pages — full snapshots like the Surah pages. They used to be meta-only
  // (empty #root), so crawlers saw no verses and no intro, and Google left most
  // of them "Crawled – currently not indexed". The data is built from the
  // committed Surah cache exactly as backend/routes/juz.js buildLocalJuz() does
  // (Alafasy audio, which is what the cache holds), and embedded so the page
  // shows at once without the API call.
  console.log('Prerendering Juz snapshots (1-30)...');
  {
    const surahsByNumber = new Map();
    for (const f of fs.readdirSync(cacheDir).filter((name) => name.endsWith('.json'))) {
      const s = JSON.parse(fs.readFileSync(path.join(cacheDir, f), 'utf-8'));
      surahsByNumber.set(s.surahNumber, s);
    }
    if (surahsByNumber.size !== 114) {
      console.error(`❌ Expected 114 cached Surahs in ${cacheDir}, found ${surahsByNumber.size}.`);
      await vite.close();
      process.exit(1);
    }

    const juzData = Array.from({ length: 30 }, (_, i) => ({
      juzNumber: i + 1, preloadedReciter: 'alafasy', verses: [],
    }));
    for (let n = 1; n <= 114; n++) {
      const surah = surahsByNumber.get(n);
      for (const v of surah.verses) {
        const juz = juzData[v.juz - 1];
        if (!juz) {
          console.error(`❌ ${surah.surahName}:${v.number} has no valid juz (${v.juz}).`);
          await vite.close();
          process.exit(1);
        }
        juz.verses.push({
          number:          v.number,
          globalNumber:    v.globalNumber,
          surahNumber:     surah.surahNumber,
          surahName:       surah.surahName,
          arabicSurahName: surah.arabicName,
          arabic:          v.arabic,
          translation:     v.translation,
          urduTranslation: v.urduTranslation,
          audioUrl:        v.audioUrl,
          englishAudioUrl: v.englishAudioUrl,
          urduAudioUrl:    v.urduAudioUrl,
          words:           v.words,
          indopakEnd:      v.indopakEnd,
          juz:             v.juz,
          page:            v.page,
          sajda:           v.sajda,
        });
      }
    }
    const totalVerses = juzData.reduce((sum, j) => sum + j.verses.length, 0);
    if (totalVerses !== 6236) {
      console.error(`❌ Juz data has ${totalVerses}/6236 verses.`);
      await vite.close();
      process.exit(1);
    }

    for (const juz of juzData) {
      juz.totalVerses = juz.verses.length;
      const content = getJuzContent(juz.juzNumber);
      await writeSnapshot({
        route: `/juz/${juz.juzNumber}`,
        pattern: '/juz/:id',
        globalName: '__PRELOADED_JUZ_DATA__',
        scriptId: 'preloaded-juz-data',
        data: juz,
        withHelmet: true,
        check: (html) => {
          const cards = (html.match(/class="verse-card /g) || []).length;
          if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
          if (!hasArabic(html)) return 'no Arabic text';
          if (content?.intro?.length && !html.includes('surah-intro__para')) return 'no intro';
          if (!html.includes('href="/surah/')) return 'no Surah links';
          return cards === juz.totalVerses ? null : `${cards}/${juz.totalVerses} verses`;
        },
      });
    }
  }

  // /about — static text, so crawlers get the full story in the initial HTML.
  console.log('Prerendering /about snapshot...');
  await writeSnapshot({
    route: pageSeo.about.path,
    check: (html) => {
      if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
      return html.includes('about-founder') && html.includes('about-stats') ? null : 'missing founder/stats';
    },
  });

  // Pages that used to ship meta only (empty #root): crawlers got a title and
  // no content — /tasbih even had FAQPage schema with no visible FAQ, which
  // Google's structured-data guidelines don't allow. Full snapshots now.
  console.log('Prerendering /juz, /tasbih, /durood-sharif, /support, /contact snapshots...');
  const hasText = (...needles) => (html) => {
    if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
    const missing = needles.find((n) => !html.includes(n));
    return missing ? `missing "${missing}"` : null;
  };
  await writeSnapshot({
    route: pageSeo.juzList.path,
    check: (html) => {
      const cards = (html.match(/class="juz-card /g) || []).length;
      if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
      return cards === 30 ? null : `${cards}/30 Juz cards`;
    },
  });
  await writeSnapshot({ route: '/tasbih', check: hasText('What is an Online Tasbih Counter?', 'Frequently Asked Questions') });
  await writeSnapshot({
    route: '/durood-sharif',
    check: (html) => hasText('Continue Your Worship')(html) || (hasArabic(html) ? null : 'no Arabic text'),
  });
  await writeSnapshot({ route: '/support', check: hasText('Send Your Donation') });
  await writeSnapshot({ route: '/contact', check: hasText('Send Us a Message') });

  // /islamic-ai-chatbot (Ask Noor) — the chat itself only works in the browser, but its intro, starter
  // questions, "How Noor answers" and FAQ are static: crawlers get all of it.
  console.log('Prerendering /islamic-ai-chatbot snapshot...');
  await writeSnapshot({
    route: pageSeo.ask.path,
    check: hasText('Ask <span class="text-gold">Noor</span>', 'How Noor answers your questions', 'Frequently Asked Questions', 'ask-chip'),
  });

  // Prayer times: the hub and one page per city. Today's times are not baked in,
  // since they change every day and the HTML is only rebuilt on deploy; the
  // browser fills them in. The city snapshots do carry the build month's
  // timetable (labelled with its month), the Ramadan timetable, Qibla and FAQ.
  console.log(`Prerendering /prayer-times + ${CITIES.length} city snapshots...`);
  await writeSnapshot({
    route: pageSeo.prayerTimesHub.path,
    withHelmet: true,
    check: (html) => {
      if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
      const missing = CITIES.find((city) => !html.includes(`href="/prayer-times/${city.slug}"`));
      if (missing) return `no link to ${missing.name}`;
      return hasText('pt-search', 'pt-city-qibla', 'pt-faq')(html);
    },
  });
  for (const city of CITIES) {
    await writeSnapshot({
      route: `/prayer-times/${city.slug}`,
      pattern: '/prayer-times/:city',
      withHelmet: true,
      check: (html) => {
        const problem = hasText('pt-city-qibla', 'pt-faq', 'pt-city-others', 'pt-city-facts', 'pt-panel-month', 'pt-city-chart')(html);
        if (problem) return problem;
        return new RegExp(`<h1[^>]*>[\\s\\S]*?${city.name}[\\s\\S]*?</h1>`).test(html) ? null : 'H1 without the city name';
      },
    });
  }

  // /blog and every post — full snapshots like a server-rendered WordPress
  // page: the cards / the whole article are in the initial HTML, and the data
  // is embedded so the page shows at once instead of waiting on the API
  // (which took 2–5 s). The pages refresh from the API in the background, so
  // edits made since this build still show up.
  console.log(`Prerendering /blog + ${blogPosts.length} blog post snapshots...`);
  await writeSnapshot({
    route: pageSeo.blogArchive.path,
    globalName: '__PRELOADED_BLOG_LIST__',
    scriptId: 'preloaded-blog-list',
    data: blogListPage1,
    check: (html) => {
      const cards = (html.match(/class="blog-card"/g) || []).length;
      if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
      return cards === blogListPage1.blogs.length ? null : `${cards}/${blogListPage1.blogs.length} cards`;
    },
  });
  for (const post of blogPosts) {
    await writeSnapshot({
      route: `/blog/${post.slug}`,
      pattern: '/blog/:slug',
      globalName: '__PRELOADED_BLOG_POST__',
      scriptId: 'preloaded-blog-post',
      data: post,
      withHelmet: true,
      check: (html) => {
        if (countH1(html) !== 1) return `${countH1(html)} <h1>s`;
        if (!html.includes('class="post-content"')) return 'no article body';
        if (html.includes('post-404')) return 'rendered as not found';
        if (post.related.length && !html.includes('post-related')) return 'no "Read next"';
        return null;
      },
    });
  }

  // Surah pages are full-App snapshots too (Navbar + SurahView + Footer), so the
  // client's first render matches them — previously only SurahView was rendered,
  // so hydrating the full App mismatched, React threw the markup away and showed
  // <PageLoader /> until the SurahView chunk loaded. SurahView is lazy, so it's
  // preloaded once here (otherwise each render would only contain <PageLoader />).
  await preloadRoute['/surah/:id']();
  const surahViewLinks = lazyPageHeadLinks(manifest, 'src/pages/SurahView.jsx', template);

  console.log(`Fetching Surah list from ${API_BASE}/api/surah ...`);
  let surahs = [];
  try {
    surahs = await fetchJsonWithRetry(`${API_BASE}/api/surah`);
  } catch (err) {
    console.warn(`⚠️ Could not fetch Surah list (${err.message}). Falling back to local offline search...`);
    // Read local cache keys if API is unreachable
    if (fs.existsSync(cacheDir)) {
      const files = fs.readdirSync(cacheDir);
      surahs = files
        .filter(f => f.endsWith('.json'))
        .map(f => {
          const content = JSON.parse(fs.readFileSync(path.join(cacheDir, f), 'utf-8'));
          return {
            number: content.surahNumber,
            englishName: content.surahName,
            name: content.arabicName,
            nameTranslation: content.nameTranslation,
            versesCount: content.versesCount,
            revelation: content.revelation
          };
        })
        .sort((a, b) => a.number - b.number);
    }
  }

  if (surahs.length === 0) {
    console.error('❌ No surahs found locally or via API to prerender.');
    await vite.close();
    process.exit(1);
  }

  console.log(`Prerendering ${surahs.length} Surah pages...`);
  for (let i = 0; i < surahs.length; i++) {
    const s = surahs[i];
    const cacheFilePath = path.join(cacheDir, `${s.englishName}.json`);

    let fullSurah;
    if (fs.existsSync(cacheFilePath)) {
      fullSurah = JSON.parse(fs.readFileSync(cacheFilePath, 'utf-8'));
    } else {
      console.log(`[${i + 1}/114] Cache missing for ${s.englishName}. Fetching details...`);
      try {
        fullSurah = await fetchJsonWithRetry(`${API_BASE}/api/surah/${s.number}?reciter=alafasy`);
        fs.writeFileSync(cacheFilePath, JSON.stringify(fullSurah, null, 2), 'utf-8');
      } catch (err) {
        console.error(`❌ Failed to fetch details for Surah ${s.englishName}: ${err.message}`);
        await vite.close();
        process.exit(1);
      }
    }

    // Set preloaded variables
    fullSurah.preloadedReciter = 'alafasy';
    globalThis.window.__PRELOADED_SURAH_DATA__ = fullSurah;

    // Render using ReactDOMServer
    const helmetContext = {};
    let appHtml = '';
    try {
      appHtml = renderAppAt(`/surah/${s.englishName}`, helmetContext);
    } catch (renderErr) {
      console.error(`❌ Failed to SSR render Surah ${s.englishName}:`, renderErr);
      await vite.close();
      process.exit(1);
    }

    // Cleanup globals
    delete globalThis.window.__PRELOADED_SURAH_DATA__;

    const { helmet } = helmetContext;

    // Inject data and markup into #root (replacing the static loading shell)
    let html = template;
    html = html.replace('<div id="root"></div>', () => `<div id="root" data-prerender="snapshot">${appHtml}</div>`);

    const preloadedScript = `\n  <script id="preloaded-surah-data" type="application/json">${JSON.stringify(fullSurah)}</script>`;
    html = html.replace('</head>', () => `  ${surahViewLinks}\n  ${preloadedScript}\n</head>`);
    html = injectHelmet(html, helmet);

    // Save output
    const route = `/surah/${s.englishName}`;
    const routeDir = path.join(distPath, route);
    fs.mkdirSync(routeDir, { recursive: true });
    fs.writeFileSync(path.join(routeDir, 'index.html'), html);
  }

  // Close Vite server
  await vite.close();
  console.log('Vite programmatic server shut down.');

  // Validation Phase
  console.log('Validating generated Surah pages...');
  let validationPassed = true;
  for (const s of surahs) {
    const filePath = path.join(distPath, `surah/${s.englishName}/index.html`);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Validation failed: ${filePath} does not exist.`);
      validationPassed = false;
      continue;
    }
    const htmlContent = fs.readFileSync(filePath, 'utf-8');
    if (htmlContent.length < 5000) {
      console.error(`❌ Validation failed: ${filePath} is too small (${htmlContent.length} bytes).`);
      validationPassed = false;
      continue;
    }

    // Verify #root holds the snapshot (everything from it to </body>)
    const rootMatches = htmlContent.match(/<div id="root" data-prerender="snapshot">([\s\S]*)<\/body>/);
    if (!rootMatches || !rootMatches[1] || rootMatches[1].trim() === '') {
      console.error(`❌ Validation failed: ${filePath} has no #root snapshot.`);
      validationPassed = false;
      continue;
    }

    // Verify root contains every verse & no error/loading fallbacks
    const rootContent = rootMatches[1];
    if (rootContent.includes('Failed to load Surah') || rootContent.includes('class="spinner"') || rootContent.includes('>Loading...<')) {
      console.error(`❌ Validation failed: ${filePath} contains error fallback or loading spinner.`);
      validationPassed = false;
      continue;
    }

    const verseCards = (rootContent.match(/class="verse-card /g) || []).length;
    if (s.versesCount && verseCards !== s.versesCount) {
      console.error(`❌ Validation failed: ${filePath} has ${verseCards}/${s.versesCount} verses.`);
      validationPassed = false;
      continue;
    }

    const arabicRegex = /[\u0600-\u06FF]/;
    if (!arabicRegex.test(rootContent)) {
      console.error(`❌ Validation failed: ${filePath} does not contain Arabic text in #root.`);
      validationPassed = false;
      continue;
    }
  }

  if (!validationPassed) {
    console.error('❌ Build validation FAILED! Broken pages were detected.');
    process.exit(1);
  } else {
    console.log('✅ All 114 Surah pages passed build validation successfully!');
  }

  console.log('Prerendering complete!');
  console.log('🔔 Reminder: After deploying, resubmit the updated sitemap.xml in Google Search Console to update indexes.');
}

run().catch((err) => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
