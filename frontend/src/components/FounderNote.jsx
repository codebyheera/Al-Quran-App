/**
 * FounderNote.jsx: a personal note from the founder at the end of the homepage,
 * then three ways to take part. It sits straight on the page, with no card. The
 * facts are the ones on the About page; keep the two in step.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconHeartHandshake, IconShare, IconServer } from '@tabler/icons-react';
import { FOUNDER } from '../data/aboutSchema';
import './FounderNote.css';

const SHARE = {
  title: 'Al-Quran Hub',
  text: 'Read and listen to the Holy Quran for free, with no ads.',
  url: 'https://alquranhub.org',
};

/** Text with an arrow that stays on the same line as the last word. */
function WithArrow({ text }) {
  const last = text.lastIndexOf(' ') + 1;
  return (
    <>
      {text.slice(0, last)}
      <span className="founder-note__last">
        {text.slice(last)}
        <IconArrowRight size={16} stroke={2} aria-hidden="true" />
      </span>
    </>
  );
}

export default function FounderNote() {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share(SHARE);
        return;
      }
      await navigator.clipboard.writeText(SHARE.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* share sheet closed, or clipboard blocked */ }
  }

  return (
    <div className="founder-note">
      <div className="founder-note__story">
        {/* 460px is the largest size GitHub has of this photo */}
        <img
          className="founder-note__photo"
          src="https://avatars.githubusercontent.com/codebyheera?s=460"
          alt="Muhammad Subhan Naeem, founder of Al-Quran Hub, in a blue checked shirt"
          width={280}
          height={340}
          loading="lazy"
        />
        <div>
          <h2>Assalamu Alaikum, I&apos;m Subhan</h2>
          <p>
            One day I was listening to a tilawat when an ad cut in. I skipped it, and a few minutes later
            another one came. I kept wondering why there wasn&apos;t one simple place to sit with the Quran,
            with nothing pulling you away. So I started building it.
          </p>
          <p>I&apos;m a student with a full-time job, and I work on this site in my free time.</p>
          <p className="founder-note__highlight">
            If you read even one ayah here today, it was worth building.
          </p>
          <div className="founder-note__name">
            <strong>Muhammad Subhan Naeem</strong>
            <span>Founder of Al-Quran Hub</span>
          </div>
          <Link to={FOUNDER.aboutPath} className="founder-note__link">
            <WithArrow text="Read my story" />
          </Link>
        </div>
      </div>

      <div className="founder-note__ways">
        <h3>You can be part of this</h3>
        <ul>
          <li>
            <button type="button" className="founder-note__way" onClick={share}>
              <IconShare size={26} stroke={1.6} aria-hidden="true" />
              <span aria-live="polite">
                <strong><WithArrow text={copied ? 'Link copied' : 'Share it with your family'} /></strong>
                {copied ? 'Paste it in your family group.' : 'Someone may open the Quran because of you.'}
              </span>
            </button>
          </li>
          <li>
            <Link to="/support" className="founder-note__way">
              <IconServer size={26} stroke={1.6} aria-hidden="true" />
              <span>
                <strong><WithArrow text="Help with the costs" /></strong>
                I pay for the site myself. Any amount helps keep it free.
              </span>
            </Link>
          </li>
          <li>
            <div className="founder-note__way">
              <IconHeartHandshake size={26} stroke={1.6} aria-hidden="true" />
              <span><strong>Make dua</strong>Remember me and my family when you finish reading.</span>
            </div>
          </li>
        </ul>
      </div>
    </div>
  );
}
