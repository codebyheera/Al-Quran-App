/**
 * pages/SupportPage.jsx — /support, the donation page.
 *
 * Same width and card style as the other pages (.container, plain cards).
 * Left: the payment details people came for ("Send Your Donation", which
 * scripts/prerender.js checks for). Right: why it matters (the ayah, what
 * the money keeps free, a note from the founder). Below: ways to help
 * without money, so nobody leaves feeling they can't take part.
 *
 * Every fact here is also on the About page (built alone, 70+ countries,
 * started because ads broke the tilawat): keep the two in step.
 */

import { useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  IconCopy,
  IconCheck,
  IconWorld,
  IconShieldCheck,
  IconBolt,
  IconUserCheck,
  IconBook,
  IconHeadphones,
  IconMoonStars,
  IconClock,
  IconShare,
  IconMessageCircle,
  IconHeartHandshake,
  IconArrowRight,
  IconRosetteDiscountCheck,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import { pageSeo } from '../data/pageSeo';
import './SupportPage.css';

const seo = pageSeo.support;
const PAGE_URL = `https://alquranhub.org${seo.path}`;
const SITE_URL = 'https://alquranhub.org';

const ACCOUNT_ID = '03201494772';
const ACCOUNT_NAME = 'Subhan Naeem';
const IBAN = 'PK35SADA0000003201494772';

const TABS = [
  { id: 'pk', label: 'In Pakistan' },
  { id: 'intl', label: 'International' },
];

const PK_STEPS = [
  <>Open <strong>SadaPay</strong> or any banking app that supports IBFT.</>,
  <>Go to <strong>Send Money</strong> and enter the account ID <strong>{ACCOUNT_ID}</strong>.</>,
  <>Check that the name shows as <strong>{ACCOUNT_NAME}</strong>, then confirm.</>,
];

const INTL_STEPS = [
  <>Send it through your own <strong>Wise</strong> account for the lowest fees.</>,
  <>Or ask your bank for a <strong>SWIFT</strong> transfer to this IBAN.</>,
  <>Check that the name shows as <strong>{ACCOUNT_NAME}</strong>, then confirm.</>,
];

const TRUST = [
  { Icon: IconBolt, text: 'Direct transfer' },
  { Icon: IconShieldCheck, text: 'No middleman' },
  { Icon: IconUserCheck, text: 'Verified account' },
];

// Al-Baqarah 2:127, the dua of Ibrahim and Ismail (peace be upon them) while
// raising the Kaaba: "Our Lord, accept [this] from us." Words 8 to 10 of the
// ayah, copied from the site's own Quran data (data/surahs/Al-Baqara.json),
// not typed by hand.
const DUA_AR = 'رَبَّنَا تَقَبَّلْ مِنَّآ';

const KEPT_FREE = [
  { Icon: IconBook, text: 'All 114 Surahs and 30 Juz, with English and Urdu translation' },
  { Icon: IconHeadphones, text: 'Quran recitation with no ads breaking your focus' },
  { Icon: IconMoonStars, text: 'Ask Noor, the Islamic AI chatbot' },
  { Icon: IconClock, text: 'Prayer times, tasbih and the Verse of the Day' },
];

function CopyField({ label, value, mono = true }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <div className="sp-field">
      <div className="sp-field-info">
        <span className="sp-field-label">{label}</span>
        <span className={`sp-field-value${mono ? ' sp-field-value--mono' : ''}`}>{value}</span>
      </div>
      <button type="button" className={`sp-copy${copied ? ' is-copied' : ''}`} onClick={copy} aria-label={`Copy ${label}`}>
        {copied ? <IconCheck size={15} stroke={2.2} /> : <IconCopy size={15} stroke={2} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}

function ShareButton() {
  const [copied, setCopied] = useState(false);

  async function share() {
    const data = { title: 'Al-Quran Hub', text: 'Read and listen to the Holy Quran for free, with no ads.', url: SITE_URL };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // share sheet closed, or clipboard blocked: nothing to show
    }
  }

  return (
    <button type="button" className="btn btn-secondary sp-help-action" onClick={share}>
      {copied ? <IconCheck size={16} stroke={2} /> : <IconShare size={16} stroke={2} />}
      {copied ? 'Link copied' : 'Share the site'}
    </button>
  );
}

export default function SupportPage() {
  // Defaults to "In Pakistan": most visitors are local.
  const [activeTab, setActiveTab] = useState('pk');
  const tabRefs = useRef({});

  function handleTabKeyDown(e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const current = TABS.findIndex((t) => t.id === activeTab);
    const next = TABS[(current + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length];
    setActiveTab(next.id);
    tabRefs.current[next.id]?.focus();
  }

  const isPk = activeTab === 'pk';
  const steps = isPk ? PK_STEPS : INTL_STEPS;

  return (
    <div className="support-page page-enter">
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.description} />
        <meta property="og:url" content={PAGE_URL} />
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container sp-inner">
        <Breadcrumb crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Support', href: seo.path },
        ]} />

        <header className="sp-header">
          <h1>Support <span className="text-gold">Al-Quran Hub</span></h1>
          <p className="text-muted sp-subtitle">
            Al-Quran Hub has no ads, no subscriptions and no paywalls. I build and run it on my own, and your
            sadaqah pays for the servers and hosting that keep it online for everyone.
          </p>
        </header>

        <div className="sp-grid">
          {/* ── Payment details ── */}
          <section className="sp-card sp-donate" aria-labelledby="sp-donate-title">
            <h2 id="sp-donate-title">Send Your Donation</h2>
            <p className="sp-lead">Any amount helps, big or small. It reaches me directly, with nobody in between.</p>

            <div className="sp-tabs" role="tablist" aria-label="Where are you sending from?" onKeyDown={handleTabKeyDown}>
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[tab.id] = el; }}
                  type="button"
                  role="tab"
                  id={`sp-tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls="sp-panel"
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  className={`sp-tab${activeTab === tab.id ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.id === 'intl' && <IconWorld size={16} stroke={1.8} aria-hidden="true" />}
                  {tab.label}
                </button>
              ))}
            </div>

            <div id="sp-panel" role="tabpanel" aria-labelledby={`sp-tab-${activeTab}`}>
              <div className="sp-account">
                <div className="sp-account-head">
                  <span className="sp-account-logo" aria-hidden="true">
                    {isPk
                      ? <img src="/images/sadapay-logo.png" alt="" width="40" height="40" />
                      : <IconWorld size={22} stroke={1.7} />}
                  </span>
                  <div>
                    <p className="sp-account-name">{isPk ? 'SadaPay' : 'Bank transfer (IBAN)'}</p>
                    <p className="sp-account-meta">
                      {isPk ? 'Instant transfer from any Pakistani bank or wallet' : 'Works from any country'}
                    </p>
                  </div>
                  <span className="sp-verified">
                    <IconRosetteDiscountCheck size={15} stroke={2} aria-hidden="true" />
                    Verified
                  </span>
                </div>

                <div className="sp-fields">
                  {isPk
                    ? <CopyField label="Account ID" value={ACCOUNT_ID} />
                    : <CopyField label="IBAN" value={IBAN} />}
                  <CopyField label="Account holder" value={ACCOUNT_NAME} mono={false} />
                </div>
              </div>

              <h3 className="sp-steps-title">How to send</h3>
              <ol className="sp-steps">
                {steps.map((step, i) => (
                  <li key={i}>
                    <span className="sp-step-num" aria-hidden="true">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <ul className="sp-trust" aria-label="Why it is safe">
              {TRUST.map(({ Icon, text }) => (
                <li key={text}><Icon size={16} stroke={1.9} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          </section>

          {/* ── Why it matters ── */}
          <div className="sp-why">
            <figure className="sp-card sp-ayah">
              <p className="sp-ayah-ar" lang="ar" dir="rtl">
                مَن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا فَيُضَاعِفَهُ لَهُ أَضْعَافًا كَثِيرَةً
              </p>
              <blockquote className="sp-ayah-en">
                &ldquo;Who will lend Allah a goodly loan so He may multiply it for him many times over?&rdquo;
              </blockquote>
              <figcaption className="sp-ayah-ref">
                <Link to="/surah/Al-Baqara#verse-245">Al-Baqarah 2:245</Link>
              </figcaption>
            </figure>

            <section className="sp-card" aria-labelledby="sp-free-title">
              <h2 id="sp-free-title" className="sp-card-title">What your support keeps free</h2>
              <ul className="sp-list">
                {KEPT_FREE.map(({ Icon, text }) => (
                  <li key={text}>
                    <span className="sp-list-icon" aria-hidden="true"><Icon size={18} stroke={1.8} /></span>
                    {text}
                  </li>
                ))}
              </ul>
              <p className="sp-reach">
                People from <strong>more than 70 countries</strong> have read and listened here since March 2026.
                Every one of them uses it free, because of people like you.
              </p>
            </section>

            <section className="sp-card sp-founder" aria-labelledby="sp-founder-title">
              <img
                className="sp-founder-photo"
                src="https://avatars.githubusercontent.com/codebyheera?s=120"
                srcSet="https://avatars.githubusercontent.com/codebyheera?s=120 1x, https://avatars.githubusercontent.com/codebyheera?s=240 2x"
                alt="Muhammad Subhan Naeem, founder of Al-Quran Hub"
                width={56}
                height={56}
                loading="lazy"
              />
              <div>
                <h2 id="sp-founder-title" className="sp-card-title">Muhammad Subhan Naeem</h2>
                <p className="sp-founder-role">Founder, Al-Quran Hub</p>
                <p>
                  I started Al-Quran Hub after ads kept breaking my tilawat on YouTube. I&apos;m a
                  student with a job, and I run this alone in my free time. Your support helps me keep it free
                  and keep building.
                </p>
                <Link to="/about" className="sp-founder-link">
                  Read the full story <IconArrowRight size={15} stroke={2} aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </div>

        {/* ── Ways to help without money ── */}
        <section className="sp-help" aria-labelledby="sp-help-title">
          <h2 id="sp-help-title">Can&apos;t donate right now?</h2>
          <p className="text-muted sp-help-lead">That&apos;s completely fine. You can still be part of this.</p>
          {/* Every card: icon and title on one line, a short text, and a footer
              of the same height (the dua or a button), so the three line up. */}
          <div className="sp-help-grid">
            <article className="sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="sp-help-icon" aria-hidden="true"><IconHeartHandshake size={20} stroke={1.8} /></span>
                <h3>Make dua</h3>
              </div>
              <p>Remember Al-Quran Hub and everyone who reads here in your duas.</p>
              <Link
                to="/surah/Al-Baqara#verse-127"
                className="sp-help-action sp-help-dua"
                title="Our Lord, accept [this] from us. Al-Baqarah 2:127"
              >
                <span className="sp-help-dua-ar" lang="ar" dir="rtl">{DUA_AR}</span>
                <span className="sp-help-dua-en">Our Lord, accept from us</span>
              </Link>
            </article>
            <article className="sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="sp-help-icon" aria-hidden="true"><IconShare size={20} stroke={1.8} /></span>
                <h3>Share it</h3>
              </div>
              <p>Send it to a friend or your family group. Someone may read the Quran because of you.</p>
              <ShareButton />
            </article>
            <article className="sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="sp-help-icon" aria-hidden="true"><IconMessageCircle size={20} stroke={1.8} /></span>
                <h3>Send feedback</h3>
              </div>
              <p>Found a mistake, or have an idea? Tell me what to fix or build next.</p>
              <Link to="/contact" className="btn btn-secondary sp-help-action">
                <IconMessageCircle size={16} stroke={2} aria-hidden="true" />
                Contact me
              </Link>
            </article>
          </div>
        </section>

      </div>
    </div>
  );
}
