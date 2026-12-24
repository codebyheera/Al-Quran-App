/**
 * SupportPopup.jsx: asks for support 1 minute after the visitor arrives and
 * again 10 minutes after each time it is closed (lib/popupQueue.js), with everything needed to pay right there.
 *
 * On a computer it is a wide card and the visitor scans the QR with their
 * phone. On a phone it is a sheet at the bottom: they can't scan their own
 * screen, so the QR gives way to "Copy IBAN" and "Save QR" (many banking apps
 * read a QR from the gallery). Sized to fit without scrolling: check short
 * laptop windows and landscape phones after adding anything here.
 */

import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IconArrowRight, IconCheck, IconCopy, IconQrcode, IconX } from '@tabler/icons-react';
import { usePopupTurn } from '../lib/popupQueue';
import { ACCOUNT_NAME, HBL, trackDonation } from '../data/donation';
import './SupportPopup.css';

const TIMING = { afterMs: 60 * 1000, everyMs: 10 * 60 * 1000 };
const CLOSE_MS = 200; // same as the closing animation in the CSS

export default function SupportPopup() {
  // Not over the support page, which has the same details
  const onSupportPage = useLocation().pathname.replace(/\/$/, '') === '/support';
  const [isOpen, done] = usePopupTurn('support', !onSupportPage, TIMING);
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'failed'
  const [closing, setClosing] = useState(false);
  const contentRef = useRef(null);
  const closeBtnRef = useRef(null);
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
    closeBtnRef.current?.focus();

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

        if (e.shiftKey && document.activeElement === first) {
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
        ref={contentRef}
        onClick={(e) => e.stopPropagation()} // Prevent clicks inside from closing
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="support-popup-close"
          onClick={handleClose}
          aria-label="Close"
        >
          <IconX size={20} stroke={2} aria-hidden="true" />
        </button>

        <div className="support-popup-note">
          <div className="support-popup-hello">
            <img
              src="https://avatars.githubusercontent.com/codebyheera?s=120"
              alt=""
              width="48"
              height="48"
            />
            <h2 id="support-popup-heading">Assalamu Alaikum, I&apos;m Subhan</h2>
          </div>
          <p>
            I run this site on my own and keep it free of ads, so nothing comes between you and the
            Quran. If it helps you, please help me keep it going. Even a small amount counts.
          </p>
        </div>

        <div className="support-popup-pay">
          <p className="support-popup-account">
            <span>HBL, {ACCOUNT_NAME}</span>
            <strong>{HBL.iban}</strong>
          </p>
          <div className="support-popup-actions">
            <button type="button" className="btn btn-primary" onClick={copyIban}>
              {copyState === 'copied'
                ? <IconCheck size={18} stroke={2.2} aria-hidden="true" />
                : <IconCopy size={18} stroke={2} aria-hidden="true" />}
              {copyState === 'copied' ? 'IBAN copied' : 'Copy IBAN'}
            </button>
            <a
              className="btn btn-secondary support-popup-save"
              href={HBL.qrDownload}
              download="Al-Quran-Hub-HBL-QR.png"
              onClick={() => trackDonation('donate_qr_save', { place: 'popup' })}
            >
              <IconQrcode size={18} stroke={1.9} aria-hidden="true" />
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
                Outside Pakistan? More ways
                <IconArrowRight size={16} stroke={2} aria-hidden="true" />
              </Link>
            )}
          </p>
        </div>

        <div className="support-popup-qr">
          <img src={HBL.qr} alt={`QR code to pay ${ACCOUNT_NAME}'s HBL account`} width="176" height="176" />
          <p>For Pakistani bank apps</p>
        </div>
      </div>
    </div>
  );
}
