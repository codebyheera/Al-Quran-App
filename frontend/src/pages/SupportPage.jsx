/**
 * pages/SupportPage.jsx — /support, the donation page.
 *
 * Same width and card style as the other pages (.container, plain cards).
 * Left: the payment details people came for ("Send Your Donation", which
 * scripts/prerender.js checks for): HBL first, SadaPay as the other way, both
 * from data/donation.js. Right: why it matters (the ayah, what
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
  IconBook,
  IconHeadphones,
  IconMoonStars,
  IconClock,
  IconShare,
  IconMessageCircle,
  IconHeartHandshake,
  IconArrowRight,
  IconBuildingBank,
  IconQrcode,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import { ACCOUNT_NAME, HBL, SADAPAY_ID, trackDonation } from '../data/donation';
import { pageSeo } from '../data/pageSeo';
import './SupportPage.css';

const seo = pageSeo.support;
const PAGE_URL = `https://alquranhub.org${seo.path}`;
const SITE_URL = 'https://alquranhub.org';

const TABS = [
  { id: 'pk', label: 'In Pakistan' },
  { id: 'intl', label: 'International' },
];

const PK_STEPS = [
  <>Scan the QR with your banking app, or copy the <strong>IBAN</strong> and paste it under Send Money.</>,
  <>Check that the name shows as <strong>{ACCOUNT_NAME}</strong>.</>,
  <>Enter any amount you like and confirm.</>,
];

const INTL_STEPS = [
  <>With <strong>Wise</strong>, send Pakistani rupees (PKR) to this IBAN. Wise does not offer this from the UAE yet.</>,
  <>Or ask your bank for an international transfer with the <strong>IBAN</strong> and <strong>SWIFT code</strong>.</>,
  <>Check that the name shows as <strong>{ACCOUNT_NAME}</strong>, then confirm.</>,
];

/** Visitors whose clock isn't on Pakistan time start on the International tab. */
function firstTab() {
  if (import.meta.env.SSR) return 'pk';
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Karachi' ? 'pk' : 'intl';
  } catch {
    return 'pk';
  }
}

const TRUST = [
  { Icon: IconBolt, text: 'Direct transfer' },
  { Icon: IconShieldCheck, text: 'No middleman' },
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

function CopyField({ label, value, mono = true, bank = 'HBL' }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      trackDonation('donate_copy', { field: `${bank} ${label}`, place: 'support_page' });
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
  const [activeTab, setActiveTab] = useState(firstTab);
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
          <section className="panel-card sp-card sp-donate" aria-labelledby="sp-donate-title">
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
                    <IconBuildingBank size={22} stroke={1.7} />
                  </span>
                  <div>
                    <p className="sp-account-name">{isPk ? 'HBL' : 'HBL, by international transfer'}</p>
                    <p className="sp-account-meta">
                      {isPk ? 'Send from any Pakistani bank or wallet' : 'Send with Wise or from your own bank'}
                    </p>
                  </div>
                </div>

                {/* A Raast code: only Pakistani bank and wallet apps can read it */}
                <div className={`sp-qr${isPk ? '' : ' sp-qr--after'}`}>
                  <img src={HBL.qr} alt={`QR code to pay ${ACCOUNT_NAME}'s HBL account`} width="168" height="168" />
                  <div>
                    <p className="sp-qr-title">{isPk ? 'Pay with QR' : 'Have a Pakistani bank app?'}</p>
                    <p className="sp-qr-desktop">
                      {isPk
                        ? 'Open the QR scanner in your banking app and point it at this code. You only enter the amount.'
                        : 'Scan this code with it from any country. Foreign banking apps can\'t read it, so use the IBAN with those.'}
                    </p>
                    <p className="sp-qr-phone">
                      {isPk
                        ? 'Save the QR, then open it from the gallery inside your banking app.'
                        : 'Save the QR and open it from the gallery inside that app. Foreign banking apps can\'t read it, so use the IBAN with those.'}
                    </p>
                    <a
                      className="btn btn-secondary sp-qr-phone"
                      href={HBL.qrDownload}
                      download="Al-Quran-Hub-HBL-QR.png"
                      onClick={() => trackDonation('donate_qr_save', { place: 'support_page' })}
                    >
                      <IconQrcode size={17} stroke={1.9} aria-hidden="true" />
                      Save QR
                    </a>
                  </div>
                </div>

                <div className="sp-fields">
                  <CopyField label="IBAN" value={HBL.iban} />
                  {isPk
                    ? <CopyField label="Account number" value={HBL.account} />
                    : <CopyField label="SWIFT code" value={HBL.swift} />}
                  <CopyField label="Account holder" value={ACCOUNT_NAME} mono={false} />
                  {!isPk && <CopyField label="Bank" value={HBL.bank} mono={false} />}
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

              {isPk && (
                <>
                  <h3 className="sp-steps-title">Or use SadaPay</h3>
                  <div className="sp-account sp-account--other">
                    <span className="sp-account-logo" aria-hidden="true">
                      <img src="/images/sadapay-logo.png" alt="" width="40" height="40" />
                    </span>
                    <CopyField label="Account ID" value={SADAPAY_ID} bank="SadaPay" />
                  </div>
                </>
              )}
            </div>

            <ul className="sp-trust" aria-label="Why it is safe">
              {TRUST.map(({ Icon, text }) => (
                <li key={text}><Icon size={16} stroke={1.9} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          </section>

          {/* ── Why it matters ── */}
          <div className="sp-why">
            <figure className="panel-card sp-card sp-ayah">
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

            <section className="panel-card sp-card sp-free" aria-labelledby="sp-free-title">
              <h2 id="sp-free-title" className="sp-card-title">What your support keeps free</h2>
              <ul className="sp-list">
                {KEPT_FREE.map(({ Icon, text }) => (
                  <li key={text}>
                    <span className="star star--icon" aria-hidden="true"><Icon stroke={1.7} /></span>
                    {text}
                  </li>
                ))}
              </ul>
              <p className="sp-reach">
                People from <strong>more than 70 countries</strong> have read and listened here since March 2026.
                Every one of them uses it for free.
              </p>
            </section>

            <section className="panel-card sp-card sp-founder" aria-labelledby="sp-founder-title">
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
          <div className="sp-help-grid list-cards">
            <article className="star-card sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="star star--icon" aria-hidden="true"><IconHeartHandshake stroke={1.7} /></span>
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
            <article className="star-card sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="star star--icon" aria-hidden="true"><IconShare stroke={1.7} /></span>
                <h3>Share it</h3>
              </div>
              <p>Send it to a friend or your family group. Someone may read the Quran because of you.</p>
              <ShareButton />
            </article>
            <article className="star-card sp-card sp-help-card">
              <div className="sp-help-head">
                <span className="star star--icon" aria-hidden="true"><IconMessageCircle stroke={1.7} /></span>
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
