/**
 * data/verseOfDaySeo.js — FAQ content + JSON-LD for /verse-of-the-day.
 *
 * Shared by pages/VerseOfDayPage.jsx and scripts/prerender.js, so the schema
 * is in the static HTML too (same approach as data/tasbihFaqs.js).
 */

const SITE_URL = 'https://alquranhub.org';

export const VOTD_FAQS = [
  {
    question: 'How is the Verse of the Day chosen?',
    answer:
      'Each day shows one ayah (or a few connected ayahs) from a hand-picked list of more than 400 passages that read as a complete message on their own: about mercy, patience, gratitude, prayer, supplication and more. The verse changes at midnight in your own time zone, and everyone sees the same verse on the same date.',
  },
  {
    question: 'Can I read the Verse of the Day in Urdu?',
    answer:
      'Yes. Choose اردو from the language menu to read the Urdu translation (Fateh Muhammad Jalandhry). English (Sahih International), Indonesian and French are available too, and your choice is remembered.',
  },
  {
    question: 'Can I listen to the recitation?',
    answer:
      'Yes. Tap Listen to hear the ayah recited by Sheikh Mishary Al-Afasy. To read or listen to the whole Surah, tap the Surah name above the ayah: it opens the Surah at that exact ayah.',
  },
  {
    question: 'How can I share the daily ayah?',
    answer:
      'Tap Share to send it on WhatsApp, Facebook or X, copy a link, or create an image of the ayah with its translation, ready for WhatsApp Status or Instagram.',
  },
  {
    question: 'Can I get the Verse of the Day as a notification?',
    answer:
      'Yes. Turn on notifications on Al-Quran Hub and you will receive the Verse of the Day every morning.',
  },
];

export function buildVerseOfDaySchema(pageUrl, { title, description }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        url: pageUrl,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: VOTD_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Verse of the Day', item: pageUrl },
        ],
      },
    ],
  };
}
