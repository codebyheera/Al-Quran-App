/**
 * pages/AskPage.jsx — /islamic-ai-chatbot, "Ask Noor": AI answers to questions about Islam.
 *
 * The chat talks to POST /api/ask (backend routes/ask.js). Every visitor gets
 * a daily allowance of questions, counted per browser through an anonymous
 * device id (lib/deviceId.js), with no login. The server's answer is always
 * one of: a reply, DAILY_LIMIT (429) or BUSY (503), and each is shown as a
 * friendly message, never as a raw error.
 *
 * The chat history stays in this browser only (localStorage). Below the
 * chat, static content (how Noor answers, FAQ) gives the page indexable text;
 * the AI answers themselves are never indexed or turned into pages.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  IconMoonStars,
  IconArrowUp,
  IconCopy,
  IconCheck,
  IconRefresh,
  IconMessagePlus,
  IconBook2,
  IconHourglass,
  IconClock,
  IconBook,
  IconShieldCheck,
  IconWorld,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import SurahFaqSection from '../components/SurahFaqSection';
import api from '../lib/api';
import { getDeviceId } from '../lib/deviceId';
import { pageSeo } from '../data/pageSeo';
import { ASK_FAQS, ASK_DAILY_LIMIT, SUGGESTED_QUESTIONS, buildAskSchema } from '../data/askNoorSeo';
import './AskPage.css';

const seo = pageSeo.ask;
const PAGE_URL = `https://alquranhub.org${seo.path}`;

const HISTORY_KEY = 'ask_noor_chat_v1';
const MAX_STORED_MESSAGES = 40;
const MAX_LENGTH = 300;
const HISTORY_FOR_API = 6; // last 3 question/answer pairs
const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

let idCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(idCounter += 1)}`;

const isChatMessage = (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';

function loadChat() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter(isChatMessage) : [];
  } catch {
    return [];
  }
}

function saveChat(items) {
  try {
    const messages = items.filter(isChatMessage).slice(-MAX_STORED_MESSAGES);
    if (messages.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(messages));
    else localStorage.removeItem(HISTORY_KEY);
  } catch {
    // storage full or blocked: the chat still works, it just isn't kept
  }
}

// Only complete question/answer pairs go back to the server as context: a
// question that never got its answer (busy, limit) would confuse the model.
function historyForApi(items) {
  const pairs = [];
  for (let i = 0; i < items.length - 1; i += 1) {
    if (items[i].role === 'user' && items[i + 1].role === 'assistant') {
      pairs.push({ role: 'user', content: items[i].content }, { role: 'assistant', content: items[i + 1].content });
    }
  }
  return pairs.slice(-HISTORY_FOR_API);
}

function timeUntil(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return 'a moment';
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.max(1, Math.round((ms % 3600000) / 60000));
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

// `urdu` can be given from the full answer, so a half-typed one keeps its direction.
function MessageText({ text, urdu = ARABIC_SCRIPT.test(text), caret = false }) {
  const paragraphs = text.split(/\n\s*\n/);
  return (
    <div className={`ask-msg-text${urdu ? ' ask-msg-text--urdu' : ''}`} dir="auto">
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          {paragraph}
          {caret && i === paragraphs.length - 1 && <span className="ask-caret" aria-hidden="true" />}
        </p>
      ))}
    </div>
  );
}

const TYPE_TICK_MS = 18;
const TYPE_MAX_TICKS = 400; // a long answer types faster, so none takes much over 7s

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Reveals `text` a few characters at a time while `active`; shows it whole otherwise.
function useTypewriter(text, active, onDone) {
  const [shown, setShown] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!active) return undefined;
    const step = Math.max(2, Math.ceil(text.length / TYPE_MAX_TICKS));
    let count = 0;
    const id = setInterval(() => {
      count = Math.min(text.length, count + step);
      setShown(count);
      if (count >= text.length) {
        clearInterval(id);
        onDoneRef.current?.();
      }
    }, TYPE_TICK_MS);
    return () => clearInterval(id);
  }, [text, active]);

  return active ? text.slice(0, shown) : text;
}

function AssistantMessage({ message, typing = false, onTyped }) {
  const [copied, setCopied] = useState(false);
  const text = useTypewriter(message.content, typing, onTyped);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${message.content}\n\n— Ask Noor, ${PAGE_URL}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: nothing useful to show
    }
  }

  return (
    <div className="ask-msg ask-msg--assistant">
      <span className="ask-avatar" aria-hidden="true"><IconMoonStars size={17} stroke={1.8} /></span>
      <div className="ask-bubble">
        <MessageText text={text} urdu={ARABIC_SCRIPT.test(message.content)} caret={typing} />
        {!typing && message.sources?.length > 0 && (
          <div className="ask-sources">
            <span className="ask-sources-label">Read on Al-Quran Hub</span>
            <div className="ask-sources-list">
              {message.sources.map((source) => (
                <Link key={source.url} to={source.url} className="ask-source">
                  <IconBook2 size={14} stroke={2} aria-hidden="true" />
                  {source.label}
                </Link>
              ))}
            </div>
          </div>
        )}
        {!typing && (
          <div className="ask-msg-actions">
            <button type="button" className="ask-icon-btn" onClick={copy} aria-label="Copy answer">
              {copied ? <IconCheck size={15} stroke={2} /> : <IconCopy size={15} stroke={2} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Notice({ notice, quota, onRetry }) {
  if (notice.kind === 'limit') {
    return (
      <div className="ask-notice ask-notice--limit" role="status">
        <IconHourglass size={22} stroke={1.8} aria-hidden="true" />
        <div>
          <p className="ask-notice-title">You&apos;ve asked today&apos;s {quota?.limit || ASK_DAILY_LIMIT} questions</p>
          <p>
            In sha Allah, ask again tomorrow: your questions come back in {timeUntil(quota?.resetAt)}.
            Until then, why not spend a few minutes with the Quran?
          </p>
          <div className="ask-notice-links">
            <Link to="/surah" className="btn btn-primary">Read the Quran</Link>
            <Link to="/verse-of-the-day" className="btn btn-secondary">Verse of the Day</Link>
          </div>
        </div>
      </div>
    );
  }
  if (notice.kind === 'invalid') {
    return (
      <div className="ask-notice" role="status">
        <p>{notice.text}</p>
      </div>
    );
  }
  return (
    <div className="ask-notice" role="status">
      <p>
        Noor is answering a lot of questions right now. Please try again in a minute; this question
        hasn&apos;t been counted.
      </p>
      <button type="button" className="btn btn-secondary ask-retry" onClick={() => onRetry(notice)}>
        <IconRefresh size={16} stroke={2} aria-hidden="true" /> Try again
      </button>
    </div>
  );
}

export default function AskPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const autoAskRef = useRef(null);
  const [items, setItems] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState(null);
  // ISO time until which every AI model is at its rate limit (server-wide,
  // not this visitor's allowance): a "high demand" note shows until then.
  const [busyUntil, setBusyUntil] = useState(null);
  const [, setTick] = useState(0);
  const [typingId, setTypingId] = useState(null);
  const logRef = useRef(null);
  const scrollToIdRef = useRef(null);
  const inputRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const surah = searchParams.get('surah') || undefined;
  const limitReached = quota !== null && quota.remaining <= 0;
  const highDemand = busyUntil !== null && !limitReached;

  // Saved chat, a ?q= prefill and today's allowance: browser-only, so after mount.
  useEffect(() => {
    const saved = loadChat();
    setItems(saved);
    setHydrated(true);
    scrollToIdRef.current = [...saved].reverse().find((m) => m.role === 'user')?.id ?? null;
    const prefill = searchParams.get('q');
    if (prefill && location.state?.autoAsk) {
      // Sent from the Home page's Ask Noor box: ask it straight away, and drop
      // ?q= so a reload or the back button doesn't ask it a second time.
      autoAskRef.current = prefill.slice(0, MAX_LENGTH);
      const rest = new URLSearchParams(searchParams);
      rest.delete('q');
      setSearchParams(rest, { replace: true });
    } else if (prefill) {
      setInput(prefill.slice(0, MAX_LENGTH));
    }

    api
      .get('/api/ask/quota', { headers: { 'X-Device-Id': getDeviceId() } })
      .then(({ data }) => {
        if (data?.quota) setQuota(data.quota);
        setBusyUntil(data?.busyUntil || null);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The high demand note goes away by itself once its time is up.
  useEffect(() => {
    if (!busyUntil) return undefined;
    const wait = new Date(busyUntil).getTime() - Date.now();
    if (!(wait > 0)) {
      setBusyUntil(null);
      return undefined;
    }
    const id = setTimeout(() => setBusyUntil(null), Math.min(wait, 2 * 3600000));
    return () => clearTimeout(id);
  }, [busyUntil]);

  useEffect(() => {
    if (hydrated) saveChat(items);
  }, [items, hydrated]);

  // Once, when a question is sent (or the saved chat loads): bring that
  // question to the top of the chat box, so its answer starts just below it
  // and is read from the beginning. Nothing scrolls while the answer types:
  // the reader scrolls down at their own pace.
  useEffect(() => {
    const id = scrollToIdRef.current;
    const log = logRef.current;
    if (!id || !log) return;
    scrollToIdRef.current = null;
    const el = log.querySelector(`[data-msg-id="${id}"]`);
    if (!el) return;
    const top = el.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 12;
    log.scrollTop = Math.max(0, top);
  }, [items]);

  // The "comes back in 5h 12m" countdown, refreshed each minute.
  useEffect(() => {
    if (!limitReached) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, [limitReached]);

  // A new day began while the page was open: fetch the fresh allowance.
  useEffect(() => {
    if (!limitReached || !quota?.resetAt) return undefined;
    const wait = new Date(quota.resetAt).getTime() - Date.now() + 5000;
    if (!(wait > 0) || wait > 24 * 3600000) return undefined;
    const id = setTimeout(() => {
      api
        .get('/api/ask/quota', { headers: { 'X-Device-Id': getDeviceId() } })
        .then(({ data }) => {
          if (data?.quota) {
            setQuota(data.quota);
            setItems((prev) => prev.filter((i) => i.role !== 'notice'));
          }
        })
        .catch(() => {});
    }, wait);
    return () => clearTimeout(id);
  }, [limitReached, quota?.resetAt]);

  const resizeInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    // A scrollbar only once the text outgrows the box, never for the placeholder.
    el.style.overflowY = el.scrollHeight > 160 ? 'auto' : 'hidden';
  };

  useEffect(resizeInput, [input]);

  const ask = useCallback(async (text) => {
    const question = text.trim().slice(0, MAX_LENGTH);
    if (!question || loading) return;

    const history = historyForApi(itemsRef.current);
    const questionId = newId();
    scrollToIdRef.current = questionId;
    setItems((prev) => [...prev.filter((i) => i.role !== 'notice'), { id: questionId, role: 'user', content: question }]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post(
        '/api/ask',
        { message: question, history, surah },
        { headers: { 'X-Device-Id': getDeviceId() }, timeout: 45000 },
      );
      const answerId = newId();
      setItems((prev) => [...prev, { id: answerId, role: 'assistant', content: data.reply, sources: data.sources || [] }]);
      setTypingId(prefersReducedMotion() ? null : answerId);
      if (data.quota) setQuota(data.quota);
      if (data.busyUntil === null) setBusyUntil(null);
    } catch (err) {
      const status = err.response?.status;
      const body = err.response?.data;
      let notice;
      if (status === 429 && body?.code === 'DAILY_LIMIT') {
        if (body.quota) setQuota(body.quota);
        notice = { kind: 'limit' };
      } else if (status === 400 && body?.error) {
        notice = { kind: 'invalid', text: body.error };
      } else {
        notice = { kind: 'busy', question };
        if (body?.busyUntil) setBusyUntil(body.busyUntil);
      }
      setItems((prev) => [...prev, { id: newId(), role: 'notice', ...notice }]);
    } finally {
      setLoading(false);
    }
  }, [loading, surah]);

  // A question handed over by the Home page, once the saved chat is loaded.
  useEffect(() => {
    if (!hydrated || !autoAskRef.current) return;
    const question = autoAskRef.current;
    autoAskRef.current = null;
    ask(question);
  }, [hydrated, ask]);

  function retry(notice) {
    // Drop the unanswered question and the notice, then ask it again.
    setItems((prev) => {
      const without = prev.filter((i) => i.id !== notice.id);
      const last = without[without.length - 1];
      return last?.role === 'user' && last.content === notice.question ? without.slice(0, -1) : without;
    });
    ask(notice.question);
  }

  function newChat() {
    setItems([]);
    setInput('');
    inputRef.current?.focus();
  }

  function onSubmit(e) {
    e.preventDefault();
    ask(input);
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(input);
    }
  }

  const isEmpty = items.length === 0;

  return (
    <div className="ask-page page-enter">
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords} />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.ogDescription} />
        <meta property="og:url" content={PAGE_URL} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(buildAskSchema(PAGE_URL, seo))}</script>
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container ask-page-inner">
        {/* BreadcrumbList is part of buildAskSchema's @graph above */}
        <Breadcrumb schema={false} crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Islamic AI Chatbot', href: seo.path },
        ]} />

        <header className="ask-page-header">
          <h1>Ask <span className="text-gold">Noor</span> – Islamic AI Chatbot</h1>
          <p className="text-muted ask-page-subtitle">
            Your free Islamic AI chatbot. Ask anything about Salah, fasting, Zakat, duas or the Quran,
            and get a clear answer in seconds.
          </p>
        </header>

        <section className="ask-chat" aria-label="Chat with Noor">
          <div className="ask-chat-head">
            <div className="ask-chat-title">
              <span className="ask-avatar" aria-hidden="true"><IconMoonStars size={17} stroke={1.8} /></span>
              <p className="ask-chat-name">Noor AI</p>
            </div>
            <div className="ask-chat-tools">
              {quota && (
                <span className={`ask-quota${limitReached ? ' ask-quota--empty' : ''}`} title="Questions left today">
                  {quota.remaining}/{quota.limit} left today
                </span>
              )}
              {!isEmpty && (
                <button type="button" className="ask-icon-btn" onClick={newChat} aria-label="Start a new chat">
                  <IconMessagePlus size={16} stroke={2} />
                  <span>New chat</span>
                </button>
              )}
            </div>
          </div>

          <div className={`ask-log${isEmpty && !loading ? ' ask-log--empty' : ''}`} ref={logRef} role="log" aria-live="polite" aria-busy={loading || typingId !== null}>
            {isEmpty ? (
              <div className="ask-empty">
                <p className="ask-empty-title">Assalamu alaikum! What would you like to know?</p>
                <p className="ask-empty-text">Pick a question to start, or write your own below.</p>
                <div className="ask-suggestions">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="ask-chip"
                      onClick={() => ask(q)}
                      disabled={loading || limitReached}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              items.map((item) => {
                if (item.role === 'user') {
                  return (
                    <div key={item.id} className="ask-msg ask-msg--user" data-msg-id={item.id}>
                      <div className="ask-bubble"><MessageText text={item.content} /></div>
                    </div>
                  );
                }
                if (item.role === 'assistant') {
                  return (
                    <AssistantMessage
                      key={item.id}
                      message={item}
                      typing={item.id === typingId}
                      onTyped={() => setTypingId(null)}
                    />
                  );
                }
                return <Notice key={item.id} notice={item} quota={quota} onRetry={retry} />;
              })
            )}

            {loading && (
              <div className="ask-msg ask-msg--assistant">
                <span className="ask-avatar" aria-hidden="true"><IconMoonStars size={17} stroke={1.8} /></span>
                <div className="ask-bubble ask-typing" aria-label="Noor is writing an answer">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          {limitReached && !items.some((i) => i.role === 'notice' && i.kind === 'limit') && (
            <p className="ask-limit-bar" role="status">
              <IconHourglass size={16} stroke={2} aria-hidden="true" />
              You&apos;ve asked today&apos;s {quota.limit} questions. Ask again in {timeUntil(quota.resetAt)}, in sha Allah.
            </p>
          )}

          {highDemand && (
            <p className="ask-limit-bar ask-demand-bar" role="status">
              <IconClock size={16} stroke={2} aria-hidden="true" />
              Noor is experiencing high demand right now. Please try again in a little while. Your
              questions are only counted when Noor answers.
            </p>
          )}

          <form className="ask-composer" onSubmit={onSubmit}>
            <label htmlFor="ask-input" className="ask-sr-only">Your question</label>
            <div className="ask-inputbar">
              <textarea
                id="ask-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={MAX_LENGTH}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={limitReached ? 'Ask again tomorrow' : 'Ask about Islam…'}
                disabled={limitReached}
                dir="auto"
                enterKeyHint="send"
              />
              <button
                type="submit"
                className="ask-send"
                disabled={loading || limitReached || !input.trim()}
                aria-label="Send question"
              >
                <IconArrowUp size={20} stroke={2.2} />
              </button>
            </div>
          </form>
          {input.length > MAX_LENGTH - 100 && (
            <p className="ask-counter" aria-live="polite">{input.length}/{MAX_LENGTH}</p>
          )}
          <p className="ask-disclaimer">
            Noor is an AI and can make mistakes. Answers are general guidance, not a fatwa: for detailed
            rulings and personal matters, please ask a qualified scholar.
          </p>
        </section>

        <section className="ask-about" aria-labelledby="ask-about-title">
          <h2 id="ask-about-title">How Noor answers your questions</h2>
          {/* Keep the three texts about the same length (~145 characters) so the cards line up. */}
          <div className="ask-about-grid">
            <div className="ask-about-item">
              <span className="ask-about-icon" aria-hidden="true"><IconBook size={22} stroke={1.8} /></span>
              <h3>Quran first</h3>
              <p>
                Noor checks this site&rsquo;s Sahih International translation, Surah introductions and articles
                first, and links each verse number it cites, like 2:255.
              </p>
            </div>
            <div className="ask-about-item">
              <span className="ask-about-icon" aria-hidden="true"><IconShieldCheck size={22} stroke={1.8} /></span>
              <h3>Honest about its limits</h3>
              <p>
                Noor is built not to invent hadith or issue fatwas. Where scholars differ, it says so, and for
                detailed rulings it points you to a qualified scholar.
              </p>
            </div>
            <div className="ask-about-item">
              <span className="ask-about-icon" aria-hidden="true"><IconWorld size={22} stroke={1.8} /></span>
              <h3>Free, in your language</h3>
              <p>
                Ask in English or Urdu and Noor replies in the same language. Enjoy {ASK_DAILY_LIMIT} free
                questions every day, with no account or sign-up needed to get started.
              </p>
            </div>
          </div>
          <p className="ask-about-more">
            Prefer to read for yourself? Browse <Link to="/surah">all 114 Surahs</Link>, explore{' '}
            <Link to="/quran-verses">Quran verses by topic</Link>, or start with today&apos;s{' '}
            <Link to="/verse-of-the-day">Verse of the Day</Link>.
          </p>
        </section>

        <SurahFaqSection title="Frequently Asked Questions" items={ASK_FAQS} />
      </div>
    </div>
  );
}
