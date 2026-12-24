// Hand-written, keyword-researched title/description for every static (non-Surah) route.
// Shared by each page's <Helmet> (runtime) and scripts/prerender.js (build-time static HTML)
// so the two can never drift — edit here once and both consumers pick it up automatically.

export const pageSeo = {
  home: {
    path: '/',
    title: 'Al-Quran Hub | Read Quran Pak Online Free',
    description:
      'Free Quran Pak reading, prayer times, Verse of the Day & Islamic blog. Explore all 114 Surahs and 30 Juz on Al-Quran Hub.',
    keywords: 'quran pak, read quran online, quran online, al quran',
  },
  surahList: {
    path: '/surah',
    title: 'Surahs of the Quran – Read & Listen Online Free',
    description:
      'Access all Surahs of the Holy Quran online. Read in Arabic, listen to authentic recitations, and explore each Ayah easily.',
  },
  juzList: {
    path: '/juz',
    title: 'Holy Quran Juz – Arabic Recitation Online',
    description: 'Read and listen to the complete Quran Juz online. Perfect for recitation, learning, and spiritual growth.',
  },
  bookmarks: {
    path: '/bookmarks',
    title: 'Quran Bookmarks – Save & Read Quran Online',
    description:
      'Keep track of your Quran bookmarks online. Read Surahs, listen to recitations, and explore saved Ayahs easily.',
  },
  tasbih: {
    path: '/tasbih',
    // Rewritten 2026-09-20 for CTR (was pos. 11, 0.6% CTR on "tasbih online"-type
    // queries) — leads with the Sunnah Mode 33-33-34 differentiator since that's
    // what competitors (mytasbih.com, qilaj.com) don't offer as a guided flow.
    // 2026-12-20: title and H1 moved to the searched keywords ("online tasbih
    // counter", "tasbeeh"). No dashes in visible text, by the owner's choice.
    title: 'Online Tasbih Counter (Tasbeeh) | Free Dhikr Counter 33-33-34',
    description:
      'Free online tasbih counter (tasbeeh) with Sunnah Mode 33-33-34. Count SubhanAllah, Alhamdulillah and more on a digital tasbeeh. No app download needed.',
    keywords: 'online tasbih counter, tasbih counter, tasbeeh counter, digital tasbeeh, digital tasbih, online tasbeeh counter, dhikr counter, subhanallah counter, tasbih online, tasbih counter online',
    ogDescription:
      'A free online tasbih counter and digital tasbeeh. Count SubhanAllah, Alhamdulillah, Allahu Akbar and La ilaha illAllah, with Sunnah Mode (33-33-34), streak tracking and Focus Mode.',
  },
  search: {
    path: '/search',
    title: 'Search the Holy Quran – Al-Quran Hub',
    description:
      'Search the Holy Quran by Surah name (any spelling), number, Ayah reference like 2:255, Juz, or any word in the English translation. Fast, typo-tolerant search.',
  },
  support: {
    path: '/support',
    title: 'Support Al-Quran Hub | Help Keep Quran Free for Everyone',
    description: 'Support Al-Quran Hub with a donation. Help us keep the Holy Quran free and accessible online for Muslims worldwide.',
    keywords: 'Quran, Al-Quran Hub, donate, support, sadaqah, Islamic app, free Quran online, sadaqah jariyah, Muslim community',
  },
  contact: {
    path: '/contact',
    title: 'Contact Al-Quran Hub | Feedback & Suggestions',
    description: 'Get in touch with the Al-Quran Hub team — share feedback, suggestions, or a dua. We would love to hear from you.',
  },
  about: {
    path: '/about',
    title: 'About Al-Quran Hub | Our Story & Mission',
    description:
      'Al-Quran Hub began when YouTube ads kept cutting into a Quran recitation. Meet the founder and see why the site stays free and ad-free.',
  },
  privacyPolicy: {
    path: '/privacy-policy',
    title: 'Privacy Policy | Al-Quran Hub',
    description: 'How Al-Quran Hub collects, uses, and protects your information, including our use of Google Analytics and Search Console.',
  },
  terms: {
    path: '/terms-and-conditions',
    title: 'Terms & Conditions | Al-Quran Hub',
    description: 'The rules for using Al-Quran Hub, including content sources, attribution requirements, and important disclaimers.',
  },
  blogArchive: {
    path: '/blog',
    title: 'Islamic Blog – Quran, Hadith & Spirituality | Al-Quran Hub',
    description: 'Easy to read articles on the Quran, Surah benefits, Hadith and everyday Islamic knowledge, to help you understand the words of Allah and live by them.',
  },
  duroodSharif: {
    path: '/durood-sharif',
    title: 'Durood Sharif — Durood-e-Ibrahim with Translation | Al-Quran Hub',
    description:
      'Read Durood-e-Ibrahim in Arabic with transliteration and English translation, and count your daily recitations with our free Durood counter.',
    keywords: 'durood sharif, durood e ibrahim, durood counter, salawat, blessings on the prophet',
  },
  verseOfDay: {
    path: '/verse-of-the-day',
    title: 'Verse of the Day – Daily Quran Ayah with Translation | Al-Quran Hub',
    description:
      "Read today's Quran verse with Arabic text, English & Urdu translation and recitation. A new ayah every day — listen, reflect and share it as an image.",
    keywords: 'verse of the day, quran verse of the day, ayat of the day, daily quran verse, aaj ki ayat, daily ayah, quran quote of the day',
    ogDescription:
      'A new ayah from the Holy Quran every day — Arabic, English & Urdu translation, recitation, and a shareable image for WhatsApp Status.',
  },
  ask: {
    path: '/islamic-ai-chatbot',
    // Title ≤60 and description ~150 characters, so Google shows them whole.
    title: 'Islamic AI Chatbot – Ask About Islam Free | Al-Quran Hub',
    description:
      'Have a question about Islam? Ask Noor, our free Islamic AI chatbot, and get clear answers with Quran verses linked. No sign-up, 10 questions a day.',
    keywords: 'islamic ai chatbot, islamic chatbot, islamic ai, ask about islam, ask islamic question, islamic questions and answers, quran ai, muslim ai assistant, chatgpt for islam, ask noor',
    ogDescription:
      'Ask anything about Islam and get a clear answer in seconds, with every Quran verse linked so you can read it in context. Free, 10 questions a day.',
  },
  prayerTimesHub: {
    path: '/prayer-times',
    title: 'Prayer Times Today, Namaz Timing in Pakistan & Worldwide',
    description: "Today's prayer times for your city, anywhere in the world: Fajr, Dhuhr, Asr, Maghrib and Isha with a live countdown, sehri, iftar and Qibla direction.",
    keywords: 'prayer times, islamic prayer times, prayer times today, prayer times in my location, namaz time in pakistan, namaz timing, maghrib time',
  },
};





