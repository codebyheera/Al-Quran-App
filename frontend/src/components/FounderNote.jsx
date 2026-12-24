/**
 * FounderNote.jsx: a personal note from the founder at the end of the homepage,
 * with three ways to help next to it. The facts are the ones on the About page;
 * keep the two in step.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevronRight, IconHeartHandshake, IconShare, IconServer } from '@tabler/icons-react';
import { FOUNDER } from '../data/aboutSchema';
import './FounderNote.css';

const SHARE = {
  title: 'Al-Quran Hub',
  text: 'Read and listen to the Holy Quran for free, with no ads.',
  url: 'https://alquranhub.org',
};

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
      <div className="founder-note__letter">
        <h2>Assalamu Alaikum, I&apos;m Subhan</h2>
        <p>
          One day I was listening to a tilawat when an ad cut in. I skipped it, and a few minutes later
          another one came. I kept wondering why there wasn&apos;t one simple place to sit with the Quran,
          with nothing pulling you away. So I started building it.
        </p>
        <p>
          I&apos;m 21, a student with a job, and I work on this site in my free time. If you read even one
          ayah here today, it was worth building. Come back tomorrow, even if you only have five minutes.
        </p>
        <div className="founder-note__sign">
          <img
            src="https://avatars.githubusercontent.com/codebyheera?s=144"
            srcSet="https://avatars.githubusercontent.com/codebyheera?s=144 1x, https://avatars.githubusercontent.com/codebyheera?s=288 2x"
            alt="Muhammad Subhan Naeem, founder of Al-Quran Hub"
            width={64}
            height={64}
            loading="lazy"
          />
          <div>
            <strong>Muhammad Subhan Naeem</strong>
            <span>Founder of Al-Quran Hub</span>
          </div>
          <Link to={FOUNDER.aboutPath} className="btn btn-secondary">Read my story</Link>
        </div>
      </div>

      <div className="founder-note__help">
        <h3>You can be part of this</h3>
        <ul>
          <li>
            <div className="founder-note__row">
              <IconHeartHandshake size={24} stroke={1.6} aria-hidden="true" />
              <span><strong>Make dua</strong>Remember me and my family when you finish reading.</span>
            </div>
          </li>
          <li>
            <button type="button" className="founder-note__row" onClick={share}>
              <IconShare size={24} stroke={1.6} aria-hidden="true" />
              <span aria-live="polite">
                <strong>{copied ? 'Link copied' : 'Share it with your family'}</strong>
                {copied ? 'Paste it in your family group.' : 'Someone may open the Quran because of you.'}
              </span>
              <IconChevronRight size={18} stroke={1.8} aria-hidden="true" />
            </button>
          </li>
          <li>
            <Link to="/support" className="founder-note__row">
              <IconServer size={24} stroke={1.6} aria-hidden="true" />
              <span><strong>Help with the costs</strong>I pay for the site myself. Any amount helps keep it free.</span>
              <IconChevronRight size={18} stroke={1.8} aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
