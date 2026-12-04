/**
 * data/verseOfDay.js — The curated Verse of the Day list + the day → verse rule.
 *
 * Every entry is an ayah (or a short run of ayahs, e.g. 94:5-6) that reads as
 * a complete thought on its own, plus a theme. Mid-story or rulings-only
 * verses are left out on purpose, so a visitor never sees a fragment like
 * "[and he will be told:] …" with no context.
 *
 * Adding / removing entries:
 *   1. Edit VOTD_LIST below (format: 'surah:ayah theme' or 'surah:from-to theme').
 *   2. Run `node scripts/build-verse-of-day.js` (from frontend/). It writes the
 *      per-verse files to public/votd/ and backend/data/verse-of-day.json
 *      (used by the daily push notification). Commit all of them.
 * Changing the list length reshuffles which verse falls on which day — fine,
 * just expected.
 *
 * The same day → index rule lives in backend/lib/verseOfDay.js; keep the two
 * in sync.
 */

export const VOTD_THEMES = {
  mercy:      { en: 'Mercy & Forgiveness',  ur: 'رحمت و مغفرت' },
  patience:   { en: 'Patience',             ur: 'صبر' },
  gratitude:  { en: 'Gratitude',            ur: 'شکر' },
  prayer:     { en: 'Prayer',               ur: 'نماز' },
  dua:        { en: 'Supplication',         ur: 'دعا' },
  dhikr:      { en: 'Remembrance of Allah', ur: 'ذکرِ الٰہی' },
  trust:      { en: 'Trust in Allah',       ur: 'توکل' },
  repentance: { en: 'Repentance',           ur: 'توبہ' },
  charity:    { en: 'Charity',              ur: 'صدقہ و انفاق' },
  character:  { en: 'Good Character',       ur: 'اچھے اخلاق' },
  family:     { en: 'Family & Parents',     ur: 'والدین و اہلِ خانہ' },
  justice:    { en: 'Justice',              ur: 'عدل و انصاف' },
  hereafter:  { en: 'The Hereafter',        ur: 'آخرت' },
  tawheed:    { en: 'Oneness of Allah',     ur: 'توحید' },
  quran:      { en: 'The Quran',            ur: 'قرآن' },
  signs:      { en: 'Signs in Creation',    ur: 'کائنات کی نشانیاں' },
  provision:  { en: 'Provision',            ur: 'رزق' },
  trials:     { en: 'Trials & Hope',        ur: 'آزمائش اور امید' },
  guidance:   { en: 'Guidance',             ur: 'ہدایت' },
  faith:      { en: 'Faith & Good Deeds',   ur: 'ایمان اور نیک اعمال' },
  taqwa:      { en: 'God-Consciousness',    ur: 'تقویٰ' },
  unity:      { en: 'Brotherhood',          ur: 'اخوت' },
};

const RAW = `
1:1-7 dua
2:2 quran
2:21 tawheed
2:45 patience
2:110 prayer
2:112 faith
2:115 tawheed
2:152 dhikr
2:153 patience
2:155-156 trials
2:163 tawheed
2:177 faith
2:183 taqwa
2:185 quran
2:186 dua
2:195 charity
2:201 dua
2:208 faith
2:214 trials
2:218 mercy
2:238 prayer
2:245 charity
2:250 dua
2:255 tawheed
2:256 guidance
2:257 guidance
2:261 charity
2:263 character
2:268 provision
2:269 guidance
2:271 charity
2:274 charity
2:276 charity
2:277 faith
2:280 character
2:281 hereafter
2:284 tawheed
2:285 faith
2:286 dua
3:8-9 dua
3:16-17 dua
3:18 tawheed
3:26 tawheed
3:27 signs
3:31 mercy
3:92 charity
3:102 taqwa
3:103 unity
3:104 character
3:110 character
3:133-134 character
3:135 repentance
3:139 trials
3:142 trials
3:145 hereafter
3:147 dua
3:159 character
3:160 trust
3:164 guidance
3:173 trust
3:185 hereafter
3:186 trials
3:190-191 signs
3:193-194 dua
3:200 patience
4:1 taqwa
4:26 guidance
4:27 repentance
4:28 mercy
4:29 justice
4:31 mercy
4:36 family
4:40 justice
4:48 tawheed
4:58 justice
4:59 guidance
4:79 guidance
4:86 character
4:103 prayer
4:110 repentance
4:114 character
4:124 faith
4:135 justice
4:147 gratitude
5:8 justice
5:9 faith
5:32 justice
5:35 taqwa
5:83 quran
5:119 hereafter
6:12 mercy
6:17 trust
6:32 hereafter
6:54 mercy
6:59 tawheed
6:60 tawheed
6:103 tawheed
6:120 taqwa
6:151 character
6:152 justice
6:160 mercy
6:162-163 tawheed
7:23 repentance
7:31 character
7:55 dua
7:56 mercy
7:126 dua
7:156 mercy
7:180 tawheed
7:199 character
7:201 taqwa
7:204 quran
7:205 dhikr
8:2 faith
8:24 guidance
8:29 taqwa
8:46 unity
9:51 trust
9:71 unity
9:72 hereafter
9:91 mercy
9:105 faith
9:119 character
9:128 mercy
9:129 trust
10:9 faith
10:25 guidance
10:44 justice
10:57 quran
10:58 mercy
10:62-64 taqwa
10:107 trust
11:6 provision
11:11 patience
11:56 trust
11:88 trust
11:90 repentance
11:114 prayer
11:115 patience
12:86 dua
12:87 trials
12:90 patience
12:92 mercy
12:101 dua
12:111 quran
13:11 guidance
13:22 patience
13:24 hereafter
13:28-29 dhikr
14:7 gratitude
14:24-25 character
14:34 gratitude
14:40-41 dua
15:9 quran
15:49 mercy
15:56 mercy
15:85 character
15:97-99 dhikr
16:18 gratitude
16:53 gratitude
16:78 gratitude
16:90 justice
16:96 patience
16:97 faith
16:114 gratitude
16:125 character
16:126 patience
16:127-128 patience
17:9 quran
17:23-24 family
17:25 repentance
17:26 charity
17:29 character
17:32 taqwa
17:34 justice
17:36 character
17:37 character
17:44 signs
17:53 character
17:70 gratitude
17:78-79 prayer
17:80 dua
17:82 quran
17:84 guidance
17:110 dua
17:111 tawheed
18:10 dua
18:28 dhikr
18:30 faith
18:46 hereafter
18:109 tawheed
18:110 faith
19:4 dua
19:47 family
19:65 tawheed
19:96 faith
20:2 quran
20:14 prayer
20:25-28 dua
20:46 trust
20:82 repentance
20:114 dua
20:124 dhikr
20:130 patience
20:131 provision
20:132 family
21:30 signs
21:35 trials
21:83 dua
21:87 dua
21:89 dua
21:107 mercy
22:37 taqwa
22:46 guidance
22:77 prayer
22:78 faith
23:1-2 prayer
23:96 character
23:97-98 dua
23:109 dua
23:115 hereafter
23:118 dua
24:22 mercy
24:30 taqwa
24:35 guidance
24:52 taqwa
24:55 faith
25:58 trust
25:63 character
25:67 character
25:70 repentance
25:72 character
25:74 family
25:77 dua
26:80 trust
26:83-84 dua
26:87-89 hereafter
26:217-219 trust
27:19 gratitude
27:62 dua
27:93 gratitude
28:24 dua
28:56 guidance
28:60 hereafter
28:77 charity
28:83 hereafter
28:88 tawheed
29:2 trials
29:45 prayer
29:57 hereafter
29:58 hereafter
29:60 provision
29:64 hereafter
29:69 guidance
30:21 family
30:22 signs
30:30 tawheed
30:41 signs
30:60 patience
31:12 gratitude
31:13 family
31:14 family
31:17 patience
31:18 character
31:19 character
31:22 trust
31:34 tawheed
32:16-17 prayer
33:3 trust
33:21 character
33:35 faith
33:41-42 dhikr
33:43 mercy
33:56 dhikr
33:70-71 character
34:39 provision
35:2 mercy
35:3 provision
35:5 hereafter
35:6 taqwa
35:10 faith
35:15 tawheed
35:28 signs
35:29-30 quran
35:34-35 hereafter
36:58 hereafter
36:82-83 tawheed
37:180-182 dhikr
38:26 justice
38:29 quran
39:9 prayer
39:10 patience
39:18 guidance
39:22 guidance
39:23 quran
39:36 trust
39:38 trust
39:53-54 mercy
39:62 tawheed
39:73 hereafter
40:3 mercy
40:7 mercy
40:40 faith
40:44 trust
40:55 patience
40:60 dua
40:65 tawheed
41:30-31 faith
41:33 character
41:34-35 character
41:46 justice
41:53 signs
42:11 tawheed
42:19 provision
42:25 repentance
42:30 mercy
42:36-38 trust
42:40 character
42:43 patience
43:32 provision
43:67 unity
45:13 signs
45:15 justice
46:13 faith
46:15 family
47:7 faith
47:19 repentance
47:24 quran
47:31 trials
47:38 charity
48:4 faith
49:10 unity
49:11 unity
49:12 character
49:13 unity
49:15 faith
50:16 tawheed
50:18 character
50:37 quran
50:39 dhikr
51:20-21 signs
51:49 signs
51:55 quran
51:56 tawheed
51:58 provision
52:21 family
52:48-49 dhikr
53:39-40 faith
53:42-44 tawheed
54:17 quran
55:13 gratitude
55:26-27 hereafter
55:46 taqwa
55:60 faith
57:3 tawheed
57:4 tawheed
57:7 charity
57:9 mercy
57:16 dhikr
57:20 hereafter
57:21 mercy
57:22-23 trials
58:11 character
59:18 taqwa
59:19 dhikr
59:21 quran
59:22-24 tawheed
60:7 mercy
60:8 justice
61:2-3 character
62:9-10 prayer
63:9 dhikr
63:10 charity
64:4 tawheed
64:11 trials
64:16 taqwa
64:17 charity
65:3 trust
66:8 repentance
67:1-2 trials
67:12 taqwa
67:13-14 tawheed
67:15 provision
67:19 signs
68:4 character
70:5 patience
70:19-23 prayer
71:10-12 repentance
73:8 dhikr
73:9 trust
73:10 patience
73:20 quran
74:7 patience
76:3 guidance
76:8-9 charity
79:40-41 taqwa
82:6 mercy
84:6 hereafter
85:14 mercy
87:1 dhikr
87:14-15 prayer
87:16-17 hereafter
89:27-30 hereafter
90:4 trials
91:7-10 taqwa
92:5-7 charity
93:3-5 trials
93:6-8 gratitude
93:11 gratitude
94:5-6 trials
94:7-8 prayer
95:4 gratitude
96:1-5 quran
97:3 quran
98:7-8 faith
99:7-8 justice
103:1-3 faith
108:1-3 prayer
110:1-3 repentance
112:1-4 tawheed
113:1-5 dua
114:1-6 dua
`;

/** [{ ref: '2:153', surah: 2, from: 153, to: 153, theme: 'patience' }, …] */
export const VOTD_LIST = RAW.trim().split('\n').map((line) => {
  const [ref, theme] = line.trim().split(/\s+/);
  const [s, range] = ref.split(':');
  const [from, to = from] = range.split('-').map(Number);
  return { ref, surah: Number(s), from, to, theme };
});

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Consecutive days jump ~40% through the list (a stride coprime with its
 * length), so neighbouring days never land on neighbouring ayahs, while every
 * entry still comes up exactly once per cycle.
 */
export function votdStride(length = VOTD_LIST.length) {
  let s = Math.floor(length * 0.38) || 1;
  while (gcd(s, length) !== 1) s += 1;
  return s;
}

/** Days since 1970-01-01 for a *local* calendar date (no timezone drift). */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** List index of the verse for a given local date. */
export function votdIndexForDate(date = new Date()) {
  const n = VOTD_LIST.length;
  return ((dayNumber(date) * votdStride(n)) % n + n) % n;
}

/** "YYYY-MM-DD" in the visitor's local time. */
export function localDateKey(date = new Date()) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}
