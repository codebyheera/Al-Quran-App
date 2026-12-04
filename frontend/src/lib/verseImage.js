/**
 * lib/verseImage.js — Renders a verse as a shareable image (WhatsApp Status /
 * Instagram story size, 1080×1350) and shares or downloads it.
 *
 * The Arabic is drawn in Uthmani script with the site's MeQuran font. The
 * IndoPak font is deliberately NOT used here: its permission covers only the
 * Surah and Juz pages, not other pages or images of the text.
 */

const W = 1080;
const H = 1350;
const PAD = 96;

const COLORS = {
  bgTop: '#f8f4ea',
  bgBottom: '#ede5d2',
  frame: 'rgba(160, 125, 50, 0.45)',
  gold: '#9a7524',
  arabic: '#1a1000',
  text: '#2e2a22',
  muted: '#7a6f5a',
};

const FONT_UI = "'Inter', 'Segoe UI', Arial, sans-serif";
const FONT_AR = "'MeQuran', 'Amiri', 'Traditional Arabic', serif";
const FONT_UR = "'Gulzar', 'Noto Nastaliq Urdu', 'Noto Naskh Arabic', serif";

async function loadFonts() {
  if (!document.fonts?.load) return;
  const wanted = [`48px ${FONT_AR}`, `32px ${FONT_UR}`, `32px ${FONT_UI}`, `bold 32px ${FONT_UI}`];
  // Never let a slow font block sharing for long.
  await Promise.race([
    Promise.allSettled(wanted.map((f) => document.fonts.load(f, 'بسم abc'))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}

/** Splits text into lines that fit `maxWidth` with the context's current font. */
function wrap(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Largest font size (from `max` down to `min`) whose wrapped text fits `maxHeight`. */
function fit(ctx, text, { family, max, min, lineHeight, maxWidth, maxHeight, weight = '' }) {
  for (let size = max; size >= min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`.trim();
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length * size * lineHeight <= maxHeight) return { size, lines };
  }
  ctx.font = `${weight} ${min}px ${family}`.trim();
  const lines = wrap(ctx, text, maxWidth);
  const maxLines = Math.max(1, Math.floor(maxHeight / (min * lineHeight)));
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s+\S*$/, '')} …`;
  }
  return { size: min, lines };
}

function drawLines(ctx, lines, { x, y, size, lineHeight }) {
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * lineHeight));
  return y + lines.length * size * lineHeight;
}

/**
 * @param {object} v
 * @param {string} v.arabic       Uthmani text (ayah numbers already included)
 * @param {string} v.translation  Translation in the chosen language
 * @param {boolean} v.rtl         Translation is right-to-left (Urdu)
 * @param {string} v.reference    e.g. "Surah Al-Anbiyaa 21:83"
 * @param {string} v.label        Small heading, e.g. "VERSE OF THE DAY"
 * @returns {Promise<Blob>} PNG
 */
export async function renderVerseImage({ arabic, translation, rtl, reference, label }) {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background + frame
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, COLORS.bgTop);
  bg.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = COLORS.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const cx = W / 2;
  const maxWidth = W - PAD * 2;

  // Label
  ctx.fillStyle = COLORS.gold;
  ctx.font = `600 28px ${FONT_UI}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText(label, cx, 110);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // Layout first (fit sizes), then draw centred between the label and the
  // reference, so short ayahs don't leave a big empty gap at the bottom.
  const TOP = 180;
  const BOTTOM = H - 250;
  const GAP = 68; // divider block between Arabic and translation
  const AR_LH = 1.9;
  const TR_LH = rtl ? 2.0 : 1.5;

  ctx.direction = 'rtl';
  const ar = fit(ctx, arabic, { family: FONT_AR, max: 66, min: 30, lineHeight: AR_LH, maxWidth, maxHeight: 520 });
  const arH = ar.lines.length * ar.size * AR_LH;

  ctx.direction = rtl ? 'rtl' : 'ltr';
  const trSpace = BOTTOM - TOP - arH - GAP;
  const tr = rtl
    ? fit(ctx, translation, { family: FONT_UR, max: 44, min: 24, lineHeight: TR_LH, maxWidth, maxHeight: trSpace })
    : fit(ctx, translation, { family: FONT_UI, max: 38, min: 22, lineHeight: TR_LH, maxWidth, maxHeight: trSpace });
  const trH = tr.lines.length * tr.size * TR_LH;

  let y = TOP + Math.max(0, (BOTTOM - TOP - (arH + GAP + trH)) / 2);

  // Arabic
  ctx.direction = 'rtl';
  ctx.font = `${ar.size}px ${FONT_AR}`;
  ctx.fillStyle = COLORS.arabic;
  y = drawLines(ctx, ar.lines, { x: cx, y, size: ar.size, lineHeight: AR_LH });

  // Divider
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(cx - 60, y + 22, 120, 3);
  y += GAP;

  // Translation
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.font = `${tr.size}px ${rtl ? FONT_UR : FONT_UI}`;
  ctx.fillStyle = COLORS.text;
  drawLines(ctx, tr.lines, { x: cx, y, size: tr.size, lineHeight: TR_LH });

  // Reference + site
  ctx.direction = 'ltr';
  ctx.fillStyle = COLORS.gold;
  ctx.font = `700 34px ${FONT_UI}`;
  ctx.fillText(reference, cx, H - 220);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `500 28px ${FONT_UI}`;
  ctx.fillText('alquranhub.org', cx, H - 150);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create image'))), 'image/png');
  });
}

/**
 * Shares the image through the device share sheet when it supports files,
 * otherwise downloads it. Resolves to 'shared' | 'downloaded' | 'cancelled'.
 */
export async function shareOrDownloadImage(blob, filename, { title, text } = {}) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
