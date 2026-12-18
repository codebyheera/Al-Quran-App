/**
 * components/blog/PostFeedback.jsx — "Was this article helpful?" at the end
 * of a blog post.
 *
 * Yes / No is saved to Supabase through POST /api/blogs/:slug/feedback
 * (backend routes/blogRoutes.js), keyed by this browser's anonymous id
 * (lib/deviceId.js): one vote per visitor per post, and voting again changes
 * it. "No" opens an optional box for what was missing, sent as a comment.
 *
 * The vote is also remembered in localStorage, so a visitor who comes back
 * sees "thank you" instead of the question. That's read after mount, so the
 * prerendered HTML (always the question) matches the first client render.
 */

import { useEffect, useId, useState } from 'react';
import api from '../../lib/api';
import { getDeviceId } from '../../lib/deviceId';

const MAX_COMMENT = 500;
const storageKey = (slug) => `alqh_blog_feedback_${slug}`;

function readSaved(slug) {
  try { return localStorage.getItem(storageKey(slug)); } catch { return null; }
}
function writeSaved(slug, value) {
  try { localStorage.setItem(storageKey(slug), value); } catch { /* private mode */ }
}

function sendFeedback(slug, body) {
  return api.post(`/api/blogs/${encodeURIComponent(slug)}/feedback`, body, {
    headers: { 'X-Device-Id': getDeviceId() },
    timeout: 15000,
  });
}

const ThumbUp = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 10v12" />
    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
  </svg>
);

const ThumbDown = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 14V2" />
    <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
  </svg>
);

export default function PostFeedback({ slug }) {
  // ask → (no) comment → done; or ask → (yes) done
  const [stage, setStage] = useState('ask');
  const [vote, setVote] = useState(null); // 'yes' | 'no'
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const commentId = useId();

  useEffect(() => {
    const saved = readSaved(slug);
    setVote(saved === 'yes' || saved === 'no' ? saved : null);
    setStage(saved === 'yes' || saved === 'no' ? 'done' : 'ask');
    setComment('');
    setError('');
  }, [slug]);

  const choose = async (helpful) => {
    if (sending) return;
    const value = helpful ? 'yes' : 'no';
    // Move on right away (the API can take a few seconds on a cold start);
    // go back to the question only if the vote couldn't be saved.
    setVote(value);
    setStage(helpful ? 'done' : 'comment');
    setError('');
    setSending(true);
    try {
      await sendFeedback(slug, { helpful });
      writeSaved(slug, value);
    } catch {
      setStage('ask');
      setVote(null);
      setError("Sorry, your feedback couldn't be saved. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    const text = comment.trim();
    if (!text) { setStage('done'); return; }
    setSending(true);
    setError('');
    try {
      await sendFeedback(slug, { helpful: false, comment: text });
      setStage('done');
    } catch {
      setError("Sorry, your comment couldn't be sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const changeVote = () => {
    setStage('ask');
    setComment('');
    setError('');
  };

  return (
    <section className="post-feedback" aria-label="Article feedback">
      {stage === 'ask' && (
        <div className="post-feedback-ask">
          <p className="post-feedback-question">Was this article helpful?</p>
          <div className="post-feedback-buttons">
            <button type="button" className="post-feedback-btn" onClick={() => choose(true)} aria-pressed={vote === 'yes'}>
              <ThumbUp /> Yes
            </button>
            <button type="button" className="post-feedback-btn" onClick={() => choose(false)} aria-pressed={vote === 'no'}>
              <ThumbDown /> No
            </button>
          </div>
        </div>
      )}

      {stage === 'comment' && (
        <form className="post-feedback-form" onSubmit={submitComment}>
          <label htmlFor={commentId} className="post-feedback-question">
            Thanks for telling us. What was missing or could be better?
          </label>
          <textarea
            id={commentId}
            className="post-feedback-textarea"
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
            maxLength={MAX_COMMENT}
            rows={3}
            placeholder="Optional: a missing topic, a mistake, something unclear…"
          />
          <div className="post-feedback-form-row">
            <span className="post-feedback-count">{comment.length}/{MAX_COMMENT}</span>
            <div className="post-feedback-form-actions">
              <button type="button" className="post-feedback-link" onClick={() => setStage('done')} disabled={sending}>
                Skip
              </button>
              <button type="submit" className="post-feedback-submit" disabled={sending || !comment.trim()}>
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
          </div>
        </form>
      )}

      {stage === 'done' && (
        <div className="post-feedback-done">
          <p className="post-feedback-question">
            {vote === 'no'
              ? 'JazakAllahu khairan for your feedback. We will use it to improve this article.'
              : 'JazakAllahu khairan! Glad it was helpful.'}
          </p>
          <button type="button" className="post-feedback-link" onClick={changeVote}>
            Change answer
          </button>
        </div>
      )}

      <p className="post-feedback-error" role="status" aria-live="polite">{error}</p>
    </section>
  );
}
