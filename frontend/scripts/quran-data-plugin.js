/**
 * scripts/quran-data-plugin.js — Vite plugin: Surah and Juz data as static files.
 *
 * Opening a Surah or Juz from inside the site used to wait for the API. Now the
 * site carries the data itself, as small files next to its own JS:
 *   /quran-data/<version>/surah-1.json … surah-114.json, juz-1.json … juz-30.json
 *
 * Build: written into the output folder. <version> is a hash of their content,
 * so browsers may keep them for a year (see vercel.json) and still get a new
 * file the day the text changes.
 * Dev server: answered on the fly from src/data/surahs.
 *
 * lib/quranData.js reads the folder's address from __QURAN_DATA__.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { SURAHS } from '../src/data/surahIndex.js';
import { FORMAT_VERSION, juzFromSurahs, packQuran } from '../src/lib/quranFormat.js';

const JUZ_COUNT = 30;

export default function quranData() {
  // Vite bundles its config, so this file's own folder is found from the root.
  let surahDir = fileURLToPath(new URL('../src/data/surahs', import.meta.url));
  let outDir = '';
  let version = '';
  let files = null; // name → JSON text, only during a build

  const readSurah = (n) => JSON.parse(fs.readFileSync(path.join(surahDir, `${SURAHS[n - 1].englishName}.json`), 'utf-8'));
  const readAll = () => SURAHS.map((s) => readSurah(s.number));

  function buildFiles() {
    const surahs = readAll();
    const out = new Map();
    for (const s of surahs) out.set(`surah-${s.surahNumber}.json`, JSON.stringify(packQuran('surah', s.surahNumber, s)));
    for (let n = 1; n <= JUZ_COUNT; n++) out.set(`juz-${n}.json`, JSON.stringify(packQuran('juz', n, juzFromSurahs(n, surahs))));
    return out;
  }

  return {
    name: 'quran-data',

    config(config, { command }) {
      surahDir = path.resolve(config.root || process.cwd(), 'src/data/surahs');
      if (command === 'build') {
        files = buildFiles();
        const hash = crypto.createHash('sha256').update(String(FORMAT_VERSION));
        for (const [name, json] of files) hash.update(name).update(json);
        version = hash.digest('hex').slice(0, 10);
      } else {
        version = 'dev';
      }
      return { define: { __QURAN_DATA__: JSON.stringify(`/quran-data/${version}`) } };
    },

    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },

    writeBundle() {
      const dir = path.join(outDir, 'quran-data', version);
      fs.mkdirSync(dir, { recursive: true });
      for (const [name, json] of files) fs.writeFileSync(path.join(dir, name), json);
    },

    configureServer(server) {
      server.middlewares.use('/quran-data/dev', (req, res, next) => {
        const [, kind, digits] = /^\/(surah|juz)-(\d{1,3})\.json(?:\?|$)/.exec(req.url) || [];
        const n = Number(digits);
        if (!n || n > (kind === 'juz' ? JUZ_COUNT : SURAHS.length)) { next(); return; }
        try {
          const data = kind === 'juz' ? juzFromSurahs(n, readAll()) : readSurah(n);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(packQuran(kind, n, data)));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}
