/**
 * components/RouteErrorBoundary.jsx — Keeps a failed page from blanking the site.
 *
 * Wraps the routes in App.jsx. Without it, an error while rendering a page
 * (most often its lazy JS chunk failing to download) unmounted the whole app.
 *
 * - Chunk download failed: usually a tab opened before the latest deploy
 *   (its old chunk files are gone) or a dropped connection. The page is
 *   reloaded once, which fetches the current files. A second failure within
 *   30s shows the message instead, so a visitor who is offline isn't stuck
 *   in a reload loop.
 * - Any other error: reported to Sentry and the message is shown.
 *
 * Navigating to another page clears the error (resetKey = pathname).
 */

import { Component } from 'react';
import * as Sentry from '@sentry/react';

const CHUNK_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i;
const RELOAD_KEY = 'chunk-error-reload-at';
const RELOAD_GUARD_MS = 30000;

function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
    if (Date.now() - last < RELOAD_GUARD_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // no sessionStorage: can't guard against a loop, so don't reload
  }
  window.location.reload();
  return true;
}

/**
 * For optional widgets outside the routes (player, chat, popups): if one
 * fails to load or render it simply isn't shown, instead of taking the
 * whole app down with it.
 */
export class QuietBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (!CHUNK_ERROR.test(error?.message || '')) Sentry.captureException(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default class RouteErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (CHUNK_ERROR.test(error?.message || '')) {
      reloadOnce();
      return;
    }
    Sentry.captureException(error, { contexts: { react: { componentStack: info?.componentStack } } });
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="loading-center" role="alert">
        <p style={{ color: 'var(--error)' }}>
          This page couldn&apos;t load. Please check your connection and try again.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
}
