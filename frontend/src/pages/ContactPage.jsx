/**
 * pages/ContactPage.jsx — Feedback / Contact Form
 *
 * Messages go to Web3Forms. The form title "Send Us a Message" is checked by
 * scripts/prerender.js, so keep it if the copy changes.
 */

import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  IconAlertTriangle, IconBulb, IconCircleCheck, IconMessageHeart, IconSend,
} from '@tabler/icons-react';
import Breadcrumb from '../components/Breadcrumb';
import { pageSeo } from '../data/pageSeo';
import { SOCIAL_LINKS } from '../data/socialLinks';
import './ContactPage.css';

const WEB3FORMS_ACCESS_KEY = 'f51c5806-f4da-413d-8a76-948846582654';

// What people usually write about (sidebar)
const TOPICS = [
  {
    Icon: IconAlertTriangle,
    title: 'Report a mistake',
    text: 'Something wrong in the text, a translation, the audio or an article? Tell me the page and I will fix it.',
  },
  {
    Icon: IconBulb,
    title: 'Suggest a feature',
    text: 'An idea that would make reading or listening easier for you.',
  },
  {
    Icon: IconMessageHeart,
    title: 'Feedback or a dua',
    text: 'What you like, what could be better, or a dua for the project.',
  },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) return;
    setSending(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('access_key', WEB3FORMS_ACCESS_KEY);
      formData.append('subject', 'New message from Al-Quran Hub contact form');
      formData.append('name', form.name);
      formData.append('email', form.email);
      formData.append('message', form.message);

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.message || 'Submission failed');

      setSubmitted(true);
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      console.error('Failed to send message:', err);
      setError('Your message could not be sent. Please check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="contact-page page-enter">
      <Helmet>
        <title>{pageSeo.contact.title}</title>
        <meta name="description" content={pageSeo.contact.description} />
        <link rel="canonical" href={`https://alquranhub.org${pageSeo.contact.path}`} />
      </Helmet>

      {/* Same width and side padding as the Surah and Juz pages (.container) */}
      <div className="container contact-inner">
        <Breadcrumb crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Contact', href: pageSeo.contact.path },
        ]} />

        <header className="contact-header">
          <h1>Contact <span className="text-gold">Al-Quran Hub</span></h1>
          <p className="text-muted contact-subtitle">
            Feedback, a feature idea, a mistake you spotted or just a dua. I read every message myself.
          </p>
        </header>

        <div className="contact-grid">
          {/* Form */}
          <section className="contact-card contact-form-card" aria-labelledby="contact-form-title">
            <h2 id="contact-form-title" className="contact-card-title">Send Us a Message</h2>

            {submitted ? (
              <div className="contact-success" role="status">
                <span className="contact-success-icon" aria-hidden="true">
                  <IconCircleCheck size={24} stroke={1.8} />
                </span>
                <h3>JazakAllah Khair!</h3>
                <p className="text-muted">
                  Your message has reached me. If you left your email, I will reply as soon as I can.
                </p>
                <button type="button" className="btn btn-secondary" onClick={() => setSubmitted(false)}>
                  Send another message
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit}>
                <div className="contact-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="contact-name">Your name</label>
                    <input
                      id="contact-name"
                      className="form-input"
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="e.g. Muhammad Ali"
                      value={form.name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="contact-email">
                      Email <span className="form-optional">(optional)</span>
                    </label>
                    <input
                      id="contact-email"
                      className="form-input"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="your@email.com"
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-group contact-message-group">
                  <label className="form-label" htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    className="form-textarea"
                    name="message"
                    placeholder="Write your feedback, idea or dua here"
                    value={form.message}
                    onChange={handleChange}
                    required
                  />
                </div>

                {error && <p className="contact-error" role="alert">{error}</p>}

                <div className="contact-form-foot">
                  <p className="contact-note">
                    Add your email if you would like a reply. It is only used to answer you.
                  </p>
                  <button
                    id="contact-submit"
                    type="submit"
                    className="btn btn-primary contact-submit-btn"
                    disabled={sending}
                  >
                    {sending ? (
                      <>
                        <span className="spinner contact-spinner" aria-hidden="true" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <IconSend size={17} stroke={2} aria-hidden="true" />
                        Send Message
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Sidebar */}
          <aside className="contact-side" aria-label="More ways to get in touch">
            <div className="contact-card">
              <h2 className="contact-card-title">What you can write about</h2>
              <ul className="contact-topics">
                {TOPICS.map(({ Icon, title, text }) => (
                  <li key={title} className="contact-topic">
                    <span className="contact-topic-icon" aria-hidden="true">
                      <Icon size={19} stroke={1.8} />
                    </span>
                    <div>
                      <p className="contact-topic-title">{title}</p>
                      <p className="contact-topic-text">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="contact-card">
              <h2 className="contact-card-title">Follow Al-Quran Hub</h2>
              <div className="contact-socials">
                {SOCIAL_LINKS.map(({ id, label, href, Icon }) => (
                  <a key={id} href={href} target="_blank" rel="noopener noreferrer"
                    className="contact-chip" aria-label={`${label} (opens in a new tab)`}>
                    <Icon />
                    <span>{label}</span>
                  </a>
                ))}
              </div>
              <p className="contact-side-note">
                Want to know who is behind the site? <Link to="/about">Read the story</Link>.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
