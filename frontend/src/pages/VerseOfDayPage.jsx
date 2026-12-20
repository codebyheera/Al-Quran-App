/**
 * pages/VerseOfDayPage.jsx — /verse-of-the-day
 *
 * Today's verse with the recent-days archive, plus static, crawlable content
 * (intro + FAQ) for "verse of the day" / "ayat of the day" searches.
 * scripts/prerender.js bakes the whole page into the static HTML (with the
 * build day's verse via window.__PRELOADED_VOTD__); in the browser the
 * visitor's own today's verse replaces it.
 */

import { useEffect, useState } from 'react';
import usePushNotification from '../hooks/usePushNotification';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { IconBell, IconBellCheck, IconBellOff } from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
// Imported directly (not lazy): this page is already its own chunk, and the
// build-time snapshot (scripts/prerender.js) must contain the verse itself.
import VerseOfDay from '../components/VerseOfDay';
import SurahFaqSection from '../components/SurahFaqSection';
import { pageSeo } from '../data/pageSeo';
import { VOTD_FAQS, buildVerseOfDaySchema } from '../data/verseOfDaySeo';
import './VerseOfDayPage.css';


const seo = pageSeo.verseOfDay;
const PAGE_URL = `https://alquranhub.org${seo.path}`;

/** "Get it every morning" — turns on the daily push (it sends this verse). */
function DailyReminder() {
  const { permission, setPermission, subscribed, loading, subscribeUser } = usePushNotification();
  const [supported, setSupported] = useState(false);
  const [tried, setTried] = useState(false);

  // Decided after mount, so the first client render matches any static HTML.
  useEffect(() => {
    setSupported('serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined');
  }, []);

  if (!supported) return null;

  const enable = async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') await subscribeUser();
    setTried(true);
  };

  let body;
  if (subscribed) {
    body = <p className="votd-reminder-status">✓ You&apos;re all set. The Verse of the Day will reach you every morning.</p>;
  } else if (permission === 'denied') {
    body = (
      <p className="votd-reminder-status votd-reminder-status--muted">
        Notifications are blocked for this site. Allow them from your browser&apos;s site settings, then come back here.
      </p>
    );
  } else {
    body = (
      <>
        <button type="button" className="btn btn-primary votd-reminder-btn" onClick={enable} disabled={loading}>
          {loading ? 'Turning on…' : 'Send me the daily verse'}
        </button>
        {tried && !loading && permission === 'granted' && (
          <p className="votd-reminder-status votd-reminder-status--muted">
            Couldn&apos;t turn it on just now. Please try again in a moment.
          </p>
        )}
      </>
    );
  }

  const Icon = subscribed ? IconBellCheck : permission === 'denied' ? IconBellOff : IconBell;

  return (
    <section className="votd-reminder" aria-labelledby="votd-reminder-title">
      <div className="votd-reminder-main">
        <span className={`votd-reminder-icon${subscribed ? ' votd-reminder-icon--on' : ''}`} aria-hidden="true">
          <Icon size={20} stroke={1.7} />
        </span>
        <div>
          <h2 id="votd-reminder-title">Get the Verse of the Day every morning</h2>
          <p className="text-muted">One ayah with its translation, delivered as a notification. Free, no account needed.</p>
        </div>
      </div>
      <div className="votd-reminder-action">{body}</div>
    </section>
  );
}

export default function VerseOfDayPage() {
  return (
    <div className="votd-page">
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.ogDescription} />
        <meta property="og:url" content={PAGE_URL} />
        <script type="application/ld+json">{JSON.stringify(buildVerseOfDaySchema(PAGE_URL, seo))}</script>
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container votd-page-inner">
        {/* BreadcrumbList is part of buildVerseOfDaySchema's @graph above */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Verse of the Day', href: seo.path },
        ]} />

        <header className="votd-page-header">
          <h1>Verse of the <span className="text-gold">Day</span></h1>
          <p className="text-muted votd-page-subtitle">
            A new ayah from the Holy Quran every day, with Arabic text, translation in English,
            Urdu, Indonesian or French, and recitation. Read it, reflect on it, and share it.
          </p>
        </header>

        <VerseOfDay variant="page" />

        <DailyReminder />

        <section className="votd-page-about">
          <h2>A daily moment with the Quran</h2>
          <p>
            Every passage on this page was chosen because it carries a complete message on its own:
            Allah&apos;s mercy and forgiveness, patience in hardship, gratitude, prayer, supplication,
            good character and the life to come. Reading one ayah a day, slowly and with its meaning,
            is a simple habit that keeps the heart connected to the Book of Allah.
          </p>
          <p>
            Want to read more? Open the <Link to="/surah">full list of Surahs</Link>, continue
            with <Link to="/surah/Al-Kahf">Surah Al-Kahf</Link> on Friday, or keep your dhikr going with
            the <Link to="/tasbih">digital tasbih</Link>.
          </p>
        </section>

        <SurahFaqSection title="Frequently Asked Questions" items={VOTD_FAQS} />
      </div>
    </div>
  );
}
