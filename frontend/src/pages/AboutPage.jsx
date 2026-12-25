/**
 * pages/AboutPage.jsx — /about route
 *
 * The story behind Al-Quran Hub, who builds it, what it offers and where its
 * content comes from. Prose styling comes from LegalPage.css; the page
 * layout, founder card and stats live in AboutPage.css.
 *
 * Numbers in STATS come from GA4 — update them by hand when they change.
 * Sources/credits mirror TermsPage.jsx section "Content Ownership"; keep the
 * two in sync if a source or reciter changes.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  IconBrandGithub, IconBrandLinkedin, IconBrandMedium, IconUserCircle, IconHeartHandshake,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import { pageSeo } from '../data/pageSeo';
import { buildAboutSchema, FOUNDER, FOUNDER_PROFILES, ABOUT_LAST_UPDATED } from '../data/aboutSchema';
import { SOCIAL_LINKS } from '../data/socialLinks';
import './LegalPage.css';
import './AboutPage.css';

const PAGE_URL = `https://alquranhub.org${pageSeo.about.path}`;
const SCHEMA_JSON = JSON.stringify(buildAboutSchema());

const LAST_UPDATED_LABEL = new Date(`${ABOUT_LAST_UPDATED}T00:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

const STATS = [
  { value: 'March 2026', label: 'Launched' },
  { value: '70+', label: 'Countries reached' },
  { value: '550', label: 'Monthly active users (Nov 2026)' },
  { value: '1', label: 'Developer behind it all' },
];

// Same order as FOUNDER_PROFILES (the schema's sameAs list).
const FOUNDER_LINK_META = [
  { label: 'GitHub', Icon: IconBrandGithub },
  { label: 'LinkedIn', Icon: IconBrandLinkedin },
  { label: 'Medium', Icon: IconBrandMedium },
  { label: 'About.me', Icon: IconUserCircle },
];

export default function AboutPage() {
  return (
    <div className="about-page page-enter">
      <Helmet>
        <title>{pageSeo.about.title}</title>
        <meta name="description" content={pageSeo.about.description} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={pageSeo.about.title} />
        <meta property="og:description" content={pageSeo.about.description} />
        <meta property="og:url" content={PAGE_URL} />
        <meta name="twitter:title" content={pageSeo.about.title} />
        <meta name="twitter:description" content={pageSeo.about.description} />
        <link rel="canonical" href={PAGE_URL} />
        <script type="application/ld+json">{SCHEMA_JSON}</script>
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container about-inner">
        <Breadcrumb
          schema={false}
          crumbs={[
            { label: 'Home', href: '/' },
            { label: 'About', href: '/about' },
          ]}
        />

        <header className="about-header">
          <h1>About <span className="text-gold">Al-Quran Hub</span></h1>
          <p className="text-muted about-subtitle">
            A free, ad-free place to read and listen to the Holy Quran. Built by one person, for the whole Ummah.
          </p>
          <p className="about-updated">
            By <span className="about-updated-name">{FOUNDER.name}</span>
            <span aria-hidden="true"> · </span>
            Last updated <time dateTime={ABOUT_LAST_UPDATED}>{LAST_UPDATED_LABEL}</time>
          </p>
        </header>

        <div className="about-grid">
          <section className="legal-content about-main">
            <h2>How It Started</h2>
            <p>
              One day I was listening to a Quran tilawat on YouTube. Partway through, an ad played. I skipped it and
              went back to the recitation, and a few minutes later another ad came on. Each time, the rhythm of the
              tilawat broke, and so did my focus.
            </p>
            <p>
              I kept thinking about it afterwards. Why isn&apos;t there one simple place where anyone can sit and
              listen to the Quran from beginning to end, with no ads and nothing pulling them away? That question
              became Al-Quran Hub. I started building it, and it went live in <strong>March 2026</strong>.
            </p>

            <h2>Who Builds It</h2>
            <p>
              My name is Muhammad Subhan Naeem. I am 21 years old and I am a full-stack web developer. I am also a
              student and I have a job, so I work on Al-Quran Hub in my free time. Up to now, I have built and
              managed everything on my own.
            </p>
            <p>
              I always wanted to do something non-profit that helps Muslims all over the world. Al-Quran Hub is my
              first step towards that.
            </p>

            <h2>Our Promise</h2>
            <ul>
              <li><strong>No ads, ever.</strong> Nothing will interrupt your recitation.</li>
              <li><strong>Free for everyone.</strong> No paywalls and no premium tier. Every feature is open to all.</li>
              <li><strong>Non-profit.</strong> Al-Quran Hub is funded personally and by people who{' '}
                <Link to="/support">choose to support it</Link>.</li>
              <li><strong>No account needed.</strong> Logging in is optional and only used to sync your bookmarks
                and progress. Read how we handle data in our <Link to="/privacy-policy">Privacy Policy</Link>.</li>
            </ul>

            <h2>Where We Are Today</h2>
            <p>
              In less than a year, people from more than 70 countries have used Al-Quran Hub (based on Google
              Analytics data). November 2026 was our biggest month yet, with 550 active users. Alhamdulillah. On
              22 March 2027, in sha Allah, the platform will complete its first year.
            </p>

            <h2>What You Can Do Here</h2>
            <ul>
              <li><Link to="/surah">Read all 114 Surahs</Link> and <Link to="/juz">all 30 Juz</Link> in Uthmani or
                IndoPak script, with English and Urdu translation</li>
              <li>Listen to the recitation of five reciters, plus Urdu translation audio</li>
              <li>Follow the recitation word by word, with each word highlighted as it is recited</li>
              <li>Read a new ayah every day on the <Link to="/verse-of-the-day">Verse of the Day</Link> page and
                share it as an image</li>
              <li>Browse <Link to="/quran-verses">Quran verses by topic</Link>, such as patience, mercy and
                gratitude</li>
              <li><Link to="/search">Search the Quran</Link> by Surah name, ayah reference or any word in the
                translation</li>
              <li>Count your dhikr with the <Link to="/tasbih">digital tasbih</Link> (including Sunnah Mode
                33-33-34) and send salawat with the <Link to="/durood-sharif">Durood Sharif counter</Link></li>
              <li>Check <Link to="/prayer-times">prayer times</Link> and the Qibla direction</li>
              <li><Link to="/bookmarks">Bookmark</Link> any ayah, choose from seven themes, and read articles on
                the <Link to="/blog">blog</Link></li>
            </ul>

            <h2>Sources &amp; Credits</h2>
            <p>
              Accuracy matters most when it comes to the words of Allah. Al-Quran Hub doesn&apos;t produce its own
              Quran text or translations. It uses trusted, well-known sources, and full credit belongs to them:
            </p>
            <ul>
              <li><strong>Arabic text:</strong> Al Quran Cloud API (Uthmani script) and Quran.com API (word-by-word
                data and IndoPak Nastaleeq text)</li>
              <li><strong>IndoPak font:</strong> &ldquo;AlQuran IndoPak by QuranWBW&rdquo; from{' '}
                <a href="https://quranwbw.com" target="_blank" rel="noopener noreferrer">QuranWBW.com</a>, made by
                Ayman Siddiqui. &copy; Al Qalam, &copy; Ghandhara, &copy; KFGQPC, &copy; Ayman Siddiqui. Credits:
                Abdul Majeed Khan, Arif Karim, Shakir-ul-Qadree, Jawad and other contributors. Used unmodified, with
                permission</li>
              <li><strong>Translations:</strong> Saheeh International (English) and Fateh Muhammad Jalandhry (Urdu),
                via Al Quran Cloud</li>
              <li><strong>Recitations:</strong> Abdul Basit Abdul Samad, Abdul Rahman Al-Sudais, Saad Al-Ghamidi,
                Mishary Rashid Alafasy and Yasser Al-Dossari, streamed from the Islamic Network CDN and
                everyayah.com</li>
              <li><strong>Urdu translation audio:</strong> narrated by Shamshad Ali Khan</li>
              <li><strong>Durood Sharif audio:</strong> NooreSunnat.com</li>
              <li><strong>Prayer times:</strong> worked out on this site for Pakistan (University of Islamic Sciences,
                Karachi method), and from the Aladhan API for the homepage, other countries and the Hijri date</li>
              <li><strong>Places:</strong>{' '}
                <a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer">GeoNames</a>,{' '}
                <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">Open-Meteo</a> and{' '}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>{' '}
                contributors</li>
            </ul>
            <p>
              For full usage terms, see our <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>.
            </p>

            <h2>How We Check Content</h2>
            <ul>
              <li><strong>Quran text is never typed by hand.</strong> It comes straight from the sources above and
                is shown exactly as they provide it, without any changes.</li>
              <li><strong>Translations are shown as published.</strong> We don&apos;t edit or rewrite them, and
                every translation is credited to its translator.</li>
              <li><strong>Blog articles give their references.</strong> Ayahs are quoted with their Surah and ayah
                number, and hadith with the book they come from, so you can check them yourself.</li>
              <li><strong>Mistakes get fixed.</strong> If you spot an error in the text, a translation, the audio
                or an article, please <Link to="/contact">report it here</Link>. I check every report and correct
                the page as soon as possible.</li>
            </ul>

            <h2>What&apos;s Next</h2>
            <p>
              Al-Quran Hub is only the beginning. My goal is to keep building Islamic tools and websites that anyone
              can use for free and that benefit everyone. Everything so far started with one person and an idea, and
              by the grace of Allah the platform keeps growing.
            </p>

            <h2>Get in Touch</h2>
            <p>
              Feedback, a feature idea or just a dua: I read every message. Send one through the{' '}
              <Link to="/contact">contact form</Link>, or follow Al-Quran Hub on social media:
            </p>
            <div className="about-socials">
              {SOCIAL_LINKS.map(({ id, label, href, Icon }) => (
                <a key={id} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="about-chip">
                  <Icon />
                  <span>{label}</span>
                </a>
              ))}
            </div>

          </section>

          {/* Sidebar: who builds it, the numbers, and a request for dua.
              Sticks beside the story on wide screens, follows it on phones. */}
          <aside className="about-side" aria-label="Founder and numbers">
            <div className="panel-card about-card about-founder">
              <img
                className="about-founder-photo"
                src="https://avatars.githubusercontent.com/codebyheera?s=240"
                srcSet="https://avatars.githubusercontent.com/codebyheera?s=240 1x, https://avatars.githubusercontent.com/codebyheera?s=480 2x"
                alt="Muhammad Subhan Naeem, founder of Al-Quran Hub"
                width={96}
                height={96}
                loading="lazy"
              />
              <p className="about-founder-name">Muhammad Subhan Naeem</p>
              <p className="about-founder-role">Founder &amp; Full-Stack Web Developer</p>
              <div className="about-founder-links">
                {FOUNDER_PROFILES.map((href, i) => {
                  const { label, Icon } = FOUNDER_LINK_META[i];
                  return (
                    <a key={href} href={href} target="_blank" rel="noopener noreferrer me"
                      className="about-chip" aria-label={`${label} (opens in a new tab)`}>
                      <Icon size={16} stroke={1.8} aria-hidden="true" />
                      <span>{label}</span>
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="panel-card about-card">
              <h2 className="about-card-title">In numbers</h2>
              <div className="about-stats">
                {STATS.map(({ value, label }) => (
                  <div key={label} className="about-stat">
                    <span className="about-stat-value">{value}</span>
                    <span className="about-stat-label">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="star-card star-row about-card about-dua">
              <span className="star star--icon" aria-hidden="true">
                <IconHeartHandshake stroke={1.7} />
              </span>
              <div>
                <h2 className="about-card-title">A small request</h2>
                <p className="about-dua-text">
                  If Al-Quran Hub has benefited you, please remember me and my family in your duas.
                </p>
                <p className="about-dua-thanks">May Allah accept this effort. Ameen</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
