/**
 * components/AskNoorPromo.jsx — the Home page's "Ask Noor" section.
 *
 * Built from the Home page's own pieces (section heading with a "→" link,
 * a card, the round gold .mode-card-icon from Home.css) so it sits with the
 * other sections. A question typed here, or a suggested one tapped, opens
 * the chatbot page (pages/AskPage.jsx) with ?q= and router state
 * { autoAsk: true }, so it is sent at once. The state lives in history, not
 * the URL: a copied or shared link only prefills the question.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconMoonStars, IconArrowUp } from '@tabler/icons-react';
import { pageSeo } from '../data/pageSeo';
import { ASK_DAILY_LIMIT, SUGGESTED_QUESTIONS } from '../data/askNoorSeo';
import './AskNoorPromo.css';

const ASK_PATH = pageSeo.ask.path;
const MAX_LENGTH = 300;
const askUrl = (question) => `${ASK_PATH}?q=${encodeURIComponent(question)}`;

export default function AskNoorPromo() {
  const [question, setQuestion] = useState('');
  const navigate = useNavigate();

  function onSubmit(e) {
    e.preventDefault();
    const q = question.trim().slice(0, MAX_LENGTH);
    navigate(q ? askUrl(q) : ASK_PATH, q ? { state: { autoAsk: true } } : undefined);
  }

  return (
    <>
      <div className="flex-between mb-2">
        <h2>Ask Noor</h2>
        <Link to={ASK_PATH} className="btn btn-ghost" style={{ fontSize: '0.85rem' }}>Open Chat →</Link>
      </div>

      <div className="star-card home-card noor-promo">
        <div className="noor-promo-head">
          <div className="star star--icon" aria-hidden="true">
            <IconMoonStars stroke={1.6} />
          </div>
          <div>
            <h3 className="star-card__title">Islamic AI Chatbot</h3>
            <p className="star-card__sub noor-promo-meta">
              <span>Ask in English or Urdu</span> <span>{ASK_DAILY_LIMIT} free questions a day</span>
            </p>
          </div>
        </div>

        <form className="noor-promo-form" onSubmit={onSubmit}>
          <label htmlFor="noor-promo-input" className="noor-promo-sr-only">Your question for Noor</label>
          <input
            id="noor-promo-input"
            type="text"
            value={question}
            maxLength={MAX_LENGTH}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about Islam"
            autoComplete="off"
            enterKeyHint="send"
            dir="auto"
          />
          <button type="submit" className="noor-promo-send" aria-label="Ask Noor">
            <IconArrowUp size={20} stroke={2.2} />
          </button>
        </form>

        <div className="noor-promo-chips" aria-label="Suggested questions">
          {SUGGESTED_QUESTIONS.slice(0, 3).map((q) => (
            <Link key={q} to={askUrl(q)} state={{ autoAsk: true }} className="noor-promo-chip">
              {q}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
