/**
 * pages/ProfilePage.jsx — /profile: the logged-in user's PRIVATE profile.
 * Photo (compressed in the browser), name, email (read-only), bio, sync and
 * account. Nobody else can see it — RLS only lets each user read their own row.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  IconCamera, IconTrash, IconLogout, IconCloudCheck, IconCloudX, IconCloudOff, IconRefresh, IconCheck, IconUser,
} from '@tabler/icons-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/AccountMenu';
import Breadcrumb from '../components/Breadcrumb';
import { AvatarError } from '../lib/compressAvatar';
import './ProfilePage.css';

const NAME_MAX = 60;
const BIO_MAX = 300;

function draftFrom(profile, user) {
  return {
    name: profile?.name ?? user?.user_metadata?.full_name ?? '',
    bio: profile?.bio ?? '',
  };
}

function sameDraft(a, b) {
  return a.name.trim() === b.name.trim() && a.bio.trim() === b.bio.trim();
}

const PROVIDERS = { google: 'Google', github: 'GitHub' };

/** The page around every state: loading, logged out, logged in. */
function Shell({ subtitle, children }) {
  return (
    <div className="pf-page page-enter">
      <Helmet>
        <title>My Profile | Al-Quran Hub</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container pf-inner">
        <Breadcrumb crumbs={[{ label: 'Home', href: '/' }, { label: 'Profile', href: '/profile' }]} />
        <header className="pf-header">
          <h1>Your <span className="text-gold">Profile</span></h1>
          <p className="text-muted pf-subtitle">{subtitle}</p>
        </header>
        {children}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const {
    user, profile, avatarSrc, status, openLogin, signOut, updateProfile, uploadAvatar, removeAvatar,
    sync, syncNow, deleteAccount,
  } = useAuth();

  const saved = useMemo(() => draftFrom(profile, user), [profile, user]);
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null); // { ok: boolean, text }
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const dirty = !sameDraft(draft, saved);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const lastSavedRef = useRef(saved);

  // Pick up the loaded/updated profile, unless the user has started editing
  // (i.e. their draft differs from what was loaded BEFORE this update).
  useEffect(() => {
    if (sameDraft(draftRef.current, lastSavedRef.current)) setDraft(saved);
    lastSavedRef.current = saved;
  }, [saved]);

  const nameMissing = !draft.name.trim();

  if (status === 'loading') {
    return (
      <Shell subtitle="Only you can see this page.">
        <div className="loading-center" role="status" aria-label="Loading"><div className="spinner" /></div>
      </Shell>
    );
  }

  if (!user) {
    return (
      <Shell subtitle="Login is optional. Everything on the site works without it.">
        <section className="panel-card pf-empty">
          <span className="star star--icon" aria-hidden="true"><IconCloudCheck stroke={1.7} /></span>
          <h2>Keep your reading on every device</h2>
          <p>
            Login with Google or GitHub to keep your bookmarks, reading progress and settings the
            same on all your devices.
          </p>
          <button type="button" className="btn btn-primary pf-btn" onClick={openLogin}>Login</button>
        </section>
      </Shell>
    );
  }

  const provider = PROVIDERS[user.app_metadata?.provider];
  const email = profile?.email || user.email || '';
  const memberSince = (profile?.created_at || user.created_at)
    ? new Date(profile?.created_at || user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    : null;

  function setField(key, value) {
    setSaveMsg(null);
    setDraft((d) => ({ ...d, [key]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!dirty || nameMissing || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const updated = await updateProfile({
        name: draft.name.trim().slice(0, NAME_MAX),
        bio: draft.bio.trim().slice(0, BIO_MAX) || null,
      });
      setDraft(draftFrom(updated, user));
      setSaveMsg({ ok: true, text: 'Profile saved' });
    } catch (err) {
      setSaveMsg({ ok: false, text: `Couldn't save: ${err.message}` });
    } finally {
      setSaving(false);
    }
  }

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      await uploadAvatar(file);
    } catch (err) {
      setPhotoError(err instanceof AvatarError ? err.message : `Upload failed: ${err.message}`);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(`Couldn't delete your account: ${err.message}`);
      setDeleting(false);
    }
  }

  async function handleRemovePhoto() {
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      await removeAvatar();
    } catch (err) {
      setPhotoError(`Couldn't remove photo: ${err.message}`);
    } finally {
      setPhotoBusy(false);
    }
  }

  const hasPhoto = !!profile?.avatar_path;

  return (
    <Shell subtitle="Only you can see this page.">
      <div className="pf-grid">
        {/* ── Photo, name, email, bio ─────────────────────────── */}
        <section className="panel-card pf-card pf-main" aria-label="Your details">
          <div className="pf-id">
            <div className="pf-photo">
              <Avatar src={avatarSrc} name={draft.name} email={email} size={88} />
              {photoBusy && <span className="pf-photo-busy" aria-hidden="true"><span className="spinner" /></span>}
            </div>
            <div className="pf-id-text">
              <h2 className="pf-name">{profile?.name || draft.name || 'My Profile'}</h2>
              <div className="pf-photo-actions">
                <button type="button" className="btn btn-secondary pf-btn pf-btn--sm" onClick={() => fileRef.current?.click()} disabled={photoBusy}>
                  <IconCamera size={16} stroke={1.9} aria-hidden="true" /> {hasPhoto ? 'Change photo' : 'Upload photo'}
                </button>
                {hasPhoto && (
                  <button type="button" className="btn btn-secondary pf-btn pf-btn--sm" onClick={handleRemovePhoto} disabled={photoBusy}>
                    <IconTrash size={16} stroke={1.9} aria-hidden="true" /> Remove
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhoto}
                  hidden
                />
              </div>
              {photoError
                ? <p className="pf-error" role="alert">{photoError}</p>
                : <p className="pf-hint">JPG, PNG or WebP, up to 2 MB</p>}
            </div>
          </div>

          <form className="pf-form" onSubmit={handleSave} noValidate>
            <div className="pf-row">
              <label className="pf-field">
                <span className="pf-label">Name</span>
                <input
                  type="text"
                  className="input"
                  value={draft.name}
                  maxLength={NAME_MAX}
                  onChange={(e) => setField('name', e.target.value)}
                  autoComplete="name"
                  required
                  aria-invalid={nameMissing}
                />
                {nameMissing && <span className="pf-error">Please enter your name.</span>}
              </label>

              <label className="pf-field">
                <span className="pf-label">Email</span>
                <input
                  type="text"
                  className="input pf-readonly"
                  value={email || 'Not shared'}
                  readOnly
                />
                <span className="pf-hint">Comes from your {provider || 'login'} account</span>
              </label>
            </div>

            <label className="pf-field pf-bio">
              <span className="pf-label">
                Bio <span className="pf-count">{draft.bio.length}/{BIO_MAX}</span>
              </span>
              <textarea
                className="input"
                value={draft.bio}
                maxLength={BIO_MAX}
                rows={3}
                placeholder="A few words about yourself"
                onChange={(e) => setField('bio', e.target.value)}
              />
            </label>

            <div className="pf-foot">
              <p className={saveMsg && !saveMsg.ok ? 'pf-error' : 'pf-hint'} role="status">
                {saveMsg?.ok && <IconCheck size={16} stroke={2.2} aria-hidden="true" />}
                {saveMsg ? saveMsg.text : dirty ? 'You have unsaved changes.' : ''}
              </p>
              <button type="submit" className="btn btn-primary pf-btn pf-save" disabled={!dirty || nameMissing || saving}>
                {saving ? 'Saving' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        <div className="pf-side">
          {/* ── Sync ──────────────────────────────────────────── */}
          <section className="panel-card pf-card" aria-labelledby="pf-sync-title">
            <div className="star-row">
              <span className="star star--icon" aria-hidden="true"><SyncIcon state={sync.state} /></span>
              <div>
                <h2 id="pf-sync-title" className="star-card__title">Sync</h2>
                <p className="star-card__sub" role="status">{syncLabel(sync)}</p>
              </div>
            </div>
            <p className="pf-text">
              Your bookmarks, reading progress, streak, tasbih counts and reader settings stay the
              same on every device you log in on.
            </p>
            <button type="button" className="btn btn-secondary pf-btn pf-btn--wide" onClick={syncNow} disabled={sync.state === 'syncing'}>
              <IconRefresh size={17} stroke={1.9} className={sync.state === 'syncing' ? 'pf-spin' : ''} aria-hidden="true" />
              {sync.state === 'syncing' ? 'Syncing' : 'Sync now'}
            </button>
          </section>

          {/* ── Account ───────────────────────────────────────── */}
          <section className="panel-card pf-card" aria-labelledby="pf-account-title">
            <div className="star-row">
              <span className="star star--icon" aria-hidden="true"><IconUser stroke={1.7} /></span>
              <div>
                <h2 id="pf-account-title" className="star-card__title">Account</h2>
                {memberSince && <p className="star-card__sub">Member since {memberSince}</p>}
              </div>
            </div>
            <p className="pf-text">
              Logging out only signs out this device. Log in again anytime to get your data back.
            </p>
            <button type="button" className="btn btn-secondary pf-btn pf-btn--wide" onClick={signOut}>
              <IconLogout size={17} stroke={1.9} aria-hidden="true" /> Logout
            </button>
          </section>
        </div>

        {/* ── Delete account ──────────────────────────────────── */}
        <section className="panel-card star-cta pf-delete" aria-labelledby="pf-delete-title">
          <div className="star-row star-cta__main">
            <span className="star star--icon" aria-hidden="true"><IconTrash stroke={1.7} /></span>
            <div>
              <h2 id="pf-delete-title" className="star-card__title">Delete account</h2>
              <p className="star-card__sub">
                Removes your profile, photo, bookmarks, progress and settings from our servers for
                good. Data saved on this device stays until you clear it.
              </p>
            </div>
          </div>
          {!confirmOpen ? (
            <button type="button" className="btn btn-secondary pf-btn pf-btn--danger" onClick={() => setConfirmOpen(true)}>
              Delete my account
            </button>
          ) : (
            <div className="pf-confirm">
              <label className="pf-field">
                <span className="pf-label">Type DELETE to confirm</span>
                <input
                  type="text"
                  className="input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={deleting}
                  autoFocus
                />
              </label>
              <button
                type="button"
                className="btn btn-secondary pf-btn"
                onClick={() => { setConfirmOpen(false); setConfirmText(''); setDeleteError(null); }}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn pf-btn pf-btn--delete"
                onClick={handleDelete}
                disabled={confirmText.trim().toUpperCase() !== 'DELETE' || deleting}
              >
                {deleting ? 'Deleting' : 'Delete for good'}
              </button>
              {deleteError && <p className="pf-error" role="alert">{deleteError}</p>}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}

function SyncIcon({ state }) {
  if (state === 'error') return <IconCloudX stroke={1.7} />;
  if (state === 'offline') return <IconCloudOff stroke={1.7} />;
  return <IconCloudCheck stroke={1.7} />;
}

function syncLabel({ state, lastSyncedAt, error }) {
  if (state === 'syncing') return 'Syncing your data';
  if (state === 'offline') return "You're offline. Changes will sync when you're back online.";
  if (state === 'error') return `Couldn't sync right now${error ? ` (${error})` : ''}. We'll try again automatically.`;
  if (lastSyncedAt) {
    const time = new Date(lastSyncedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return `Last synced at ${time}`;
  }
  return 'Waiting to sync';
}
