/**
 * data/quranTopics.js — SEO content for the "Quran Verses by Topic" pages
 * (/quran-verses and /quran-verses/:slug).
 *
 * Each topic maps to a theme in data/verseOfDay.js, so its page lists every
 * curated Verse of the Day passage on that theme. The verse data itself is
 * built by scripts/build-verse-of-day.js into public/votd/themes/<theme>.json.
 *
 * Shared by the pages and scripts/prerender.js (titles/meta/JSON-LD + the
 * static snapshot), same reasoning as data/pageSeo.js.
 */

import { VOTD_THEMES } from './verseOfDay.js';

const SITE_URL = 'https://alquranhub.org';
export const TOPICS_PATH = '/quran-verses';

export const QURAN_TOPICS = [
  {
    theme: 'patience', slug: 'patience',
    h1: 'Quran Verses About Patience (Sabr)',
    title: 'Quran Verses About Patience (Sabr) with Translation | Al-Quran Hub',
    description: 'Read Quran verses about patience (sabr) in Arabic with English and Urdu translation and recitation. Ayahs that bring comfort in hard times.',
    intro: 'Patience (sabr) is mentioned in the Quran again and again: in loss, in worship, and in holding back from what is wrong. These ayahs remind us that Allah is with the patient and that no hardship is wasted.',
    keywords: 'quran verses about patience, sabr in quran, ayat about patience, quran verses on patience in hard times',
  },
  {
    theme: 'mercy', slug: 'mercy-and-forgiveness',
    h1: "Quran Verses About Allah's Mercy & Forgiveness",
    title: "Quran Verses About Allah's Mercy & Forgiveness | Al-Quran Hub",
    description: "Quran verses about Allah's mercy and forgiveness in Arabic with English and Urdu translation. Ayahs of hope for anyone who has made mistakes.",
    intro: "Allah describes Himself as the Most Merciful and the Forgiving more than any other quality. These ayahs speak of a mercy that encompasses everything, and a door of forgiveness that stays open to whoever turns back to Him.",
    keywords: 'quran verses about mercy, quran verses about forgiveness, allah mercy in quran, rahmah ayat',
  },
  {
    theme: 'dua', slug: 'duas',
    h1: 'Duas from the Quran (Quranic Supplications)',
    title: 'Duas from the Quran – Quranic Supplications with Translation | Al-Quran Hub',
    description: 'Duas from the Holy Quran in Arabic with English and Urdu translation and audio: the supplications of the Prophets and the believers.',
    intro: 'The Quran teaches us how to ask Allah: the duas of Adam, Ibrahim, Musa, Yunus, Zakariyya and the believers, for forgiveness, guidance, family, ease and a good end. Read, listen and make them part of your own supplication.',
    keywords: 'duas from quran, quranic duas, rabbana duas, supplications in the quran, dua in quran with translation',
  },
  {
    theme: 'gratitude', slug: 'gratitude',
    h1: 'Quran Verses About Gratitude (Shukr)',
    title: 'Quran Verses About Gratitude (Shukr) with Translation | Al-Quran Hub',
    description: 'Quran verses about gratitude and thankfulness (shukr) in Arabic with English and Urdu translation. Remember the countless blessings of Allah.',
    intro: 'If you were to count the blessings of Allah, you could never number them. These ayahs call us to gratitude (shukr), and carry the promise that whoever is grateful will be given more.',
    keywords: 'quran verses about gratitude, shukr in quran, quran verses about being thankful, if you are grateful i will increase you',
  },
  {
    theme: 'prayer', slug: 'prayer',
    h1: 'Quran Verses About Prayer (Salah)',
    title: 'Quran Verses About Prayer (Salah) with Translation | Al-Quran Hub',
    description: 'Quran verses about prayer (salah) in Arabic with English and Urdu translation and recitation. Ayahs on establishing prayer and its reward.',
    intro: 'Salah is the pillar of a believer\'s day. These ayahs speak of establishing the prayer, of praying with humility, of the night prayer, and of how prayer keeps a person away from wrongdoing.',
    keywords: 'quran verses about prayer, salah in quran, namaz ayat, quran verses about salah',
  },
  {
    theme: 'dhikr', slug: 'remembrance-of-allah',
    h1: 'Quran Verses About Remembrance of Allah (Dhikr)',
    title: 'Quran Verses About Remembrance of Allah (Dhikr) | Al-Quran Hub',
    description: 'Quran verses about the remembrance of Allah (dhikr) with English and Urdu translation. In the remembrance of Allah do hearts find rest.',
    intro: '"Verily, in the remembrance of Allah do hearts find rest." These ayahs invite us to remember Allah morning and evening, standing, sitting and lying down, and promise that whoever remembers Him is remembered by Him.',
    keywords: 'quran verses about dhikr, remembrance of allah in quran, zikr ayat, hearts find rest in remembrance of allah',
  },
  {
    theme: 'trust', slug: 'trust-in-allah',
    h1: 'Quran Verses About Trusting Allah (Tawakkul)',
    title: 'Quran Verses About Trust in Allah (Tawakkul) | Al-Quran Hub',
    description: 'Quran verses about trusting Allah (tawakkul) in Arabic with English and Urdu translation. Whoever relies upon Allah, He is sufficient for him.',
    intro: 'Tawakkul is doing what you can and leaving the outcome to Allah. These ayahs remind us that Allah is sufficient for whoever relies on Him, and that nothing reaches us except what He has written.',
    keywords: 'quran verses about trusting allah, tawakkul in quran, hasbunallah ayat, rely on allah quran',
  },
  {
    theme: 'repentance', slug: 'repentance',
    h1: 'Quran Verses About Repentance (Tawbah)',
    title: 'Quran Verses About Repentance (Tawbah) with Translation | Al-Quran Hub',
    description: 'Quran verses about repentance (tawbah) and seeking forgiveness (istighfar) in Arabic with English and Urdu translation.',
    intro: 'No sin is too great for Allah to forgive. These ayahs on tawbah and istighfar call the believer back to his Lord, sincerely and without despair, and describe how Allah replaces bad deeds with good.',
    keywords: 'quran verses about repentance, tawbah in quran, istighfar ayat, quran verses about seeking forgiveness',
  },
  {
    theme: 'charity', slug: 'charity',
    h1: 'Quran Verses About Charity (Sadaqah & Spending)',
    title: 'Quran Verses About Charity (Sadaqah) with Translation | Al-Quran Hub',
    description: 'Quran verses about charity, sadaqah and spending in the way of Allah, in Arabic with English and Urdu translation and recitation.',
    intro: 'Spending for the sake of Allah, openly or in secret, is like a seed that grows seven ears, each with a hundred grains. These ayahs teach generosity, kindness to the needy, and giving without reminders or harm.',
    keywords: 'quran verses about charity, sadaqah in quran, zakat ayat, spending in the way of allah',
  },
  {
    theme: 'character', slug: 'good-character',
    h1: 'Quran Verses About Good Character & Manners',
    title: 'Quran Verses About Good Character & Manners | Al-Quran Hub',
    description: 'Quran verses about good character, kindness, humility and manners (akhlaq) in Arabic with English and Urdu translation.',
    intro: 'The Quran shapes how a believer speaks, walks and treats others: with humility, honesty, gentle words and patience with people. These ayahs are a guide to akhlaq for daily life.',
    keywords: 'quran verses about good character, akhlaq in quran, quran verses about kindness, manners in quran',
  },
  {
    theme: 'family', slug: 'parents-and-family',
    h1: 'Quran Verses About Parents & Family',
    title: 'Quran Verses About Parents & Family with Translation | Al-Quran Hub',
    description: 'Quran verses about parents, family, marriage and children in Arabic with English and Urdu translation, including duas for parents.',
    intro: 'After worshipping Allah alone, the Quran commands kindness to parents. These ayahs speak of honouring mother and father, of love and mercy between spouses, and of duas for our families.',
    keywords: 'quran verses about parents, quran verses about family, dua for parents in quran, quran verses about marriage',
  },
  {
    theme: 'justice', slug: 'justice',
    h1: 'Quran Verses About Justice',
    title: 'Quran Verses About Justice with Translation | Al-Quran Hub',
    description: 'Quran verses about justice and fairness in Arabic with English and Urdu translation. Stand firm for justice, even against yourselves.',
    intro: 'Allah commands justice, even against ourselves and our closest relatives, and even with people we dislike. These ayahs set the standard of fairness in word, trade and judgement.',
    keywords: 'quran verses about justice, adl in quran, fairness in quran, stand firm for justice',
  },
  {
    theme: 'hereafter', slug: 'hereafter',
    h1: 'Quran Verses About the Hereafter (Akhirah)',
    title: 'Quran Verses About the Hereafter (Akhirah) | Al-Quran Hub',
    description: 'Quran verses about the Hereafter, death and Paradise (Jannah) in Arabic with English and Urdu translation and recitation.',
    intro: 'This world is short; the Hereafter is lasting. These ayahs remind us that every soul will taste death, that every deed will be seen, and describe the peace awaiting those who believed and did good.',
    keywords: 'quran verses about the hereafter, akhirah in quran, quran verses about death, quran verses about jannah',
  },
  {
    theme: 'tawheed', slug: 'oneness-of-allah',
    h1: 'Quran Verses About the Oneness of Allah (Tawheed)',
    title: 'Quran Verses About Tawheed (Oneness of Allah) | Al-Quran Hub',
    description: 'Quran verses about the oneness of Allah (tawheed), His names and attributes, including Ayat al-Kursi and Surah Al-Ikhlas, with translation.',
    intro: 'Tawheed, the oneness of Allah, is the heart of the Quran\'s message. These ayahs, including Ayat al-Kursi and Surah Al-Ikhlas, describe who Allah is: the One, the Ever-Living, the Creator, to whom belong the best names.',
    keywords: 'quran verses about tawheed, oneness of allah in quran, names of allah in quran, ayat al kursi',
  },
  {
    theme: 'quran', slug: 'about-the-quran',
    h1: 'Quran Verses About the Quran',
    title: 'What the Quran Says About Itself – Verses with Translation | Al-Quran Hub',
    description: 'What the Quran says about itself: guidance, healing and mercy. Verses about reciting and reflecting on the Quran, with English and Urdu translation.',
    intro: 'The Quran describes itself as guidance, light, healing and a reminder made easy. These ayahs encourage us to recite it, listen to it and reflect on its meanings.',
    keywords: 'quran verses about the quran, what the quran says about itself, quran is healing, reflect on the quran',
  },
  {
    theme: 'signs', slug: 'signs-in-creation',
    h1: 'Quran Verses About Nature & the Signs of Allah',
    title: 'Quran Verses About Nature & the Signs of Allah | Al-Quran Hub',
    description: 'Quran verses about the creation of the heavens and earth, nature and the signs of Allah, in Arabic with English and Urdu translation.',
    intro: 'The heavens and the earth, the alternation of night and day, the birds in the sky and the diversity of our languages and colours: the Quran calls all of these signs for people who reflect.',
    keywords: 'quran verses about nature, signs of allah in quran, quran verses about creation, quran and the universe',
  },
  {
    theme: 'provision', slug: 'rizq',
    h1: 'Quran Verses About Rizq (Provision)',
    title: 'Quran Verses About Rizq (Provision) with Translation | Al-Quran Hub',
    description: 'Quran verses about rizq and provision in Arabic with English and Urdu translation. Allah provides for every creature on earth.',
    intro: 'Every creature on earth has its provision with Allah. These ayahs bring peace about rizq: that Allah is the Provider, the Firm Possessor of strength, who extends and restricts provision as He wills.',
    keywords: 'quran verses about rizq, provision in quran, quran verses about sustenance, ayat for rizq',
  },
  {
    theme: 'trials', slug: 'hardship-and-hope',
    h1: 'Quran Verses About Hardship, Trials & Hope',
    title: 'Quran Verses About Hardship & Hope with Translation | Al-Quran Hub',
    description: 'Quran verses about hardship, trials and hope in Arabic with English and Urdu translation. Indeed, with hardship comes ease.',
    intro: '"Indeed, with hardship comes ease." These ayahs explain why tests come to every believer, how the patient respond to them, and give hope to anyone going through a difficult time.',
    keywords: 'quran verses about hardship, quran verses for hard times, with hardship comes ease, quran verses about hope',
  },
  {
    theme: 'guidance', slug: 'guidance',
    h1: 'Quran Verses About Guidance (Hidayah)',
    title: 'Quran Verses About Guidance (Hidayah) with Translation | Al-Quran Hub',
    description: 'Quran verses about guidance (hidayah) in Arabic with English and Urdu translation. Allah brings the believers out of darkness into light.',
    intro: 'Guidance is a gift from Allah. These ayahs describe how He brings the believers out of darkness into light, and how those who strive for Him are guided to His ways.',
    keywords: 'quran verses about guidance, hidayah in quran, ayat about guidance, straight path quran',
  },
  {
    theme: 'faith', slug: 'faith-and-good-deeds',
    h1: 'Quran Verses About Faith & Good Deeds',
    title: 'Quran Verses About Faith & Good Deeds | Al-Quran Hub',
    description: 'Quran verses about faith (iman) and righteous deeds in Arabic with English and Urdu translation and recitation.',
    intro: 'Again and again, the Quran joins "those who believe" with "and do righteous deeds". These ayahs describe what true faith looks like, and the reward promised to every man and woman who lives by it.',
    keywords: 'quran verses about faith, iman in quran, righteous deeds in quran, quran verses about good deeds',
  },
  {
    theme: 'taqwa', slug: 'taqwa',
    h1: 'Quran Verses About Taqwa (God-Consciousness)',
    title: 'Quran Verses About Taqwa with Translation | Al-Quran Hub',
    description: 'Quran verses about taqwa (God-consciousness and piety) in Arabic with English and Urdu translation.',
    intro: 'Taqwa is being mindful of Allah in private and in public. These ayahs show its fruits: a criterion to tell right from wrong, forgiveness of sins, and a great reward.',
    keywords: 'quran verses about taqwa, piety in quran, god consciousness quran, fear of allah quran',
  },
  {
    theme: 'unity', slug: 'brotherhood',
    h1: 'Quran Verses About Brotherhood & Unity',
    title: 'Quran Verses About Brotherhood & Unity | Al-Quran Hub',
    description: 'Quran verses about brotherhood, unity and respect between people, in Arabic with English and Urdu translation.',
    intro: '"The believers are but brothers." These ayahs call for unity, reconciliation and respect, and remind all of mankind that we were made into nations and tribes to know one another.',
    keywords: 'quran verses about brotherhood, unity in quran, the believers are brothers, quran verses about respect',
  },
];

export const TOPICS_HUB_SEO = {
  path: TOPICS_PATH,
  title: 'Quran Verses by Topic – Ayahs with Translation | Al-Quran Hub',
  description: 'Browse Quran verses by topic: patience, mercy, duas, gratitude, prayer, rizq, parents and more, in Arabic with English and Urdu translation and audio.',
  keywords: 'quran verses by topic, quran verses about, ayat by topic, quran topics, quranic verses with translation',
};

export function getTopicBySlug(slug) {
  return QURAN_TOPICS.find((t) => t.slug === slug) || null;
}

export function getTopicByTheme(theme) {
  return QURAN_TOPICS.find((t) => t.theme === theme) || null;
}

export const topicPath = (topic) => `${TOPICS_PATH}/${topic.slug}`;

/** Every theme in verseOfDay.js must have a topic page. */
export const TOPICS_COMPLETE = Object.keys(VOTD_THEMES).every((id) => getTopicByTheme(id));

export function buildTopicsHubSchema(counts = {}) {
  const url = `${SITE_URL}${TOPICS_PATH}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: TOPICS_HUB_SEO.title,
        description: TOPICS_HUB_SEO.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: QURAN_TOPICS.length,
          itemListElement: QURAN_TOPICS.map((t, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: t.h1 + (counts[t.theme] ? ` (${counts[t.theme]} passages)` : ''),
            url: `${SITE_URL}${topicPath(t)}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Quran Verses by Topic', item: url },
        ],
      },
    ],
  };
}

/** @param entries [{ ref, surahName }] in page order */
export function buildTopicSchema(topic, entries = []) {
  const url = `${SITE_URL}${topicPath(topic)}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: topic.title,
        headline: topic.h1,
        description: topic.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: entries.length,
          itemListElement: entries.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `Surah ${e.surahName} ${e.ref}`,
            url: `${url}#ayah-${e.ref.replace(/[:]/g, '-')}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Quran Verses by Topic', item: `${SITE_URL}${TOPICS_PATH}` },
          { '@type': 'ListItem', position: 3, name: VOTD_THEMES[topic.theme]?.en || topic.h1, item: url },
        ],
      },
    ],
  };
}
