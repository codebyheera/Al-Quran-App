/**
 * SupportPopup.jsx: asks for support 1 minute after the visitor arrives, then
 * not again for 24 hours after it is closed (lib/popupQueue.js), with everything
 * needed to pay right there.
 *
 * It speaks for the site, not the founder: no photo or greeting (his story is on
 * /support). His name is only there because banks show it as the account name.
 *
 * On a computer it is a wide card and the visitor scans the QR with their
 * phone. On a phone it is a sheet at the bottom: they can't scan their own
 * screen, so the QR gives way to "Copy IBAN" and "Save QR" (many banking apps
 * read a QR from the gallery). Sized to fit without scrolling: check short
 * laptop windows and landscape phones after adding anything here.
 */

import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePopupTurn } from '../lib/popupQueue';
import { ACCOUNT_NAME, HBL, trackDonation } from '../data/donation';
import './SupportPopup.css';

const TIMING = { afterMs: 60 * 1000, everyMs: 24 * 60 * 60 * 1000, modal: true };
const CLOSE_MS = 200; // same as the closing animation in the CSS
const IBAN_GROUPS = HBL.iban.match(/.{1,4}/g); // in fours, as banks print it

export default function SupportPopup() {
  // Not over the support page, which has the same details
  const onSupportPage = useLocation().pathname.replace(/\/$/, '') === '/support';
  const [isOpen, done] = usePopupTurn('support', !onSupportPage, TIMING);
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'failed'
  const [closing, setClosing] = useState(false);
  const contentRef = useRef(null);
  const previouslyFocusedRef = useRef(null);

  function finish() {
    done();
    setClosing(false);
    setCopyState('idle');
  }

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(finish, CLOSE_MS);
  };

  async function copyIban() {
    try {
      await navigator.clipboard.writeText(HBL.iban);
      setCopyState('copied');
      trackDonation('donate_copy', { field: 'IBAN', place: 'popup' });
    } catch {
      setCopyState('failed');
    }
  }

  // Focus trap + Escape-to-close + restore focus on close
  useEffect(() => {
    if (!isOpen) return;

    trackDonation('support_popup_view');
    previouslyFocusedRef.current = document.activeElement;
    // The dialog itself, not a button, so nothing opens with a focus mark on it
    contentRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }

      if (e.key === 'Tab' && contentRef.current) {
        // Save QR is hidden on computers
        const focusable = [...contentRef.current.querySelectorAll('button, [href]')].filter((el) => el.offsetParent);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && [first, contentRef.current].includes(document.activeElement)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    // Locking the scroll removes the page's scrollbar: fill its width, so the
    // page behind doesn't jump sideways
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      // preventScroll: the last button used may be far up the page by now
      previouslyFocusedRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className={`support-popup-overlay${closing ? ' is-closing' : ''}`} onClick={handleClose}>
      <div
        className="support-popup-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-popup-heading"
        tabIndex={-1}
        ref={contentRef}
        onClick={(e) => e.stopPropagation()} // Prevent clicks inside from closing
      >
        <div className="support-popup-head">
          <h2 id="support-popup-heading">Support <span className="text-gold">Al-Quran Hub</span></h2>
          <button type="button" className="support-popup-close" onClick={handleClose}>Close</button>
        </div>

        <p className="support-popup-note">
          The Quran here is free, with no ads. Your sadaqah pays for the servers that keep it online
          for everyone. Even a small amount helps.
        </p>

        <div className="support-popup-pay">
          <dl className="support-popup-account">
            <div><dt>Bank</dt><dd>HBL</dd></div>
            <div><dt>Account name</dt><dd>{ACCOUNT_NAME}</dd></div>
            <div>
              <dt>IBAN</dt>
              {/* The gaps are CSS, so selecting it by hand copies no spaces */}
              <dd className="support-popup-iban">
                {IBAN_GROUPS.map((group, i) => <span key={i}>{group}</span>)}
              </dd>
            </div>
          </dl>
          <div className="support-popup-actions">
            <button type="button" className="btn btn-primary" onClick={copyIban}>
              {copyState === 'copied' ? 'IBAN copied' : 'Copy IBAN'}
            </button>
            <a
              className="btn btn-secondary support-popup-save"
              href={HBL.qrDownload}
              download="Al-Quran-Hub-HBL-QR.png"
              onClick={() => trackDonation('donate_qr_save', { place: 'popup' })}
            >
              Save QR
            </a>
          </div>
          {/* One line, always there, so the card never changes height */}
          <p className="support-popup-status" role="status">
            {copyState === 'copied' && 'Now paste it in your banking app.'}
            {copyState === 'failed' && 'Press and hold the IBAN to copy it.'}
            {copyState === 'idle' && (
              <Link
                to="/support"
                onClick={() => { trackDonation('support_popup_more'); finish(); }}
              >
                Outside Pakistan? See other ways
              </Link>
            )}
          </p>
        </div>

        <div className="support-popup-qr">
          <img src={HBL.qr} alt={`QR code to pay ${ACCOUNT_NAME}'s HBL account`} width="200" height="200" />
          <p>For Pakistani bank apps</p>
        </div>
      </div>
    </div>
  );
}
