'use client';

import { useState, useEffect } from 'react';
import { sendEmail } from '../actions/sendEmail';
import useMagnetic from '../hooks/useMagnetic';
import { playClickSound } from '../utils/sound';
import './Contact.css';

/* ── MessageBox (Floating Chat Bubble) ─────────────────── */
const MSG_DURATION = 3400;

function MessageBox({ type, missing, errorText, onClose }) {
  const [leaving, setLeaving] = useState(false);

  const dismiss = () => {
    setLeaving(true);
    setTimeout(onClose, 320);
  };

  useEffect(() => {
    const t = setTimeout(dismiss, MSG_DURATION);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  const isError = type === 'error';

  return (
    <div className={`msg-box ${isError ? 'msg-box--error' : 'msg-box--success'} ${leaving ? 'msg-box--out' : ''}`} role="status">
      <div className="msg-box__icon" aria-hidden="true">
        {isError ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </div>
      <div className="msg-box__content">
        <p className="msg-box__title">{isError ? (errorText ? 'Unable to Send' : 'Missing Fields') : 'Message Sent'}</p>
        {isError ? (
          errorText ? (
            <p className="msg-box__text">{errorText}</p>
          ) : (
            <div className="msg-box__text">
              Please fill in:
              <ul className="msg-box__list">
                {missing?.map((f) => <li key={f}>{f}</li>)}
              </ul>
            </div>
          )
        ) : (
          <p className="msg-box__text">Thanks for reaching out — I&apos;ll reply within 24 hours.</p>
        )}
      </div>
      <button type="button" className="msg-box__close" onClick={dismiss} aria-label="Close notification">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <div className="msg-box__progress" style={{ animationDuration: `${MSG_DURATION}ms` }} />
    </div>
  );
}

const topics = [
  'UI/UX Design',
  'Backend / API',
  'Data Viz',
  '3D Modeling',
  'General',
];

const topicPlaceholders = {
  'UI/UX Design': 'Tell me about the product, flows, or Figma prototype you need...',
  'Backend / API': 'Tell me about your architecture, API, or software requirements...',
  'Data Viz': 'Share your dataset or dashboard goals...',
  '3D Modeling': 'Describe the 3D scene, assets, or web viewer idea...',
  'General': 'Tell me a little about your project or opportunity...',
};

/* ── Socials ─────────────────────────────────────────────── */
const socials = [
  {
    name: 'GitHub',
    handle: 'Bhuwan138312',
    href: 'https://github.com/Bhuwan138312',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
        <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    handle: 'Connect',
    href: 'https://linkedin.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
];

function MagneticSocial({ href, name, handle, icon }) {
  const mag = useMagnetic(0.32);
  return (
    <a
      ref={mag.ref}
      {...mag.magneticProps}
      href={href}
      className="social-pill"
      aria-label={name}
      target="_blank"
      rel="noreferrer"
      style={{ willChange: 'transform' }}
    >
      <span className="social-pill-icon">{icon}</span>
      <span className="social-pill-text">
        <strong>{name}</strong>
        <span>{handle}</span>
      </span>
      <svg className="social-pill-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="7" y1="17" x2="17" y2="7" />
        <polyline points="7 7 17 7 17 17" />
      </svg>
    </a>
  );
}

/* ── Contact section ─────────────────────────────────────── */
export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '', botField: '' });
  const [selectedTopic, setSelectedTopic] = useState('UI/UX Design');
  const [copied, setCopied] = useState(false);
  const [localTime, setLocalTime] = useState('');
  const [msgBox, setMsgBox] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const magSubmit = useMagnetic(0.25);

  const emailAddress = 'abhistha220@gmail.com';

  // Client-only Kathmandu time display to avoid SSR hydration mismatch
  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Kathmandu',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }).format(now);
        setLocalTime(formatted);
      } catch {
        setLocalTime('');
      }
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCopyEmail = async () => {
    playClickSound();
    try {
      await navigator.clipboard.writeText(emailAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${emailAddress}`;
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // Honeypot check for spam bots
    if (form.botField) {
      setForm({ name: '', email: '', message: '', botField: '' });
      setMsgBox({ type: 'success' });
      return;
    }

    const missed = [];
    if (!form.name.trim()) missed.push('Name');
    if (!form.email.trim()) missed.push('Email');
    if (!form.message.trim()) missed.push('Message');

    if (missed.length > 0) {
      setMsgBox({ type: 'error', missing: missed });
      return;
    }

    setSubmitting(true);
    const formData = new FormData(e.target);
    const result = await sendEmail(formData);
    setSubmitting(false);

    if (result?.error) {
      setMsgBox({ type: 'error', errorText: result.error });
    } else {
      setForm({ name: '', email: '', message: '', botField: '' });
      setMsgBox({ type: 'success' });
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="contact-header reveal-fade">
          <div>
            <span className="section-tag">Say Hello</span>
            <h2 className="section-title">Let&apos;s Work Together</h2>
            <p className="contact-sub">
              Have a project, role, or idea in mind? Pick a topic below or drop a note directly.
            </p>
          </div>

          <div className="contact-live-pill">
            <span className="contact-live-dot" aria-hidden="true" />
            <span>
              Available{localTime ? ` · Kathmandu ${localTime}` : ' · Kathmandu, NP'}
            </span>
          </div>
        </div>

        <div className="contact-grid">
          {/* ── Left: Topic-Guided Message Composer Card ── */}
          <form className="contact-form-card reveal-left" onSubmit={onSubmit} noValidate>
            <div style={{ display: 'none' }} aria-hidden="true">
              <label htmlFor="botField">Do not fill this out if you are human</label>
              <input
                type="text"
                id="botField"
                name="botField"
                value={form.botField}
                onChange={handle}
                tabIndex="-1"
                autoComplete="off"
              />
            </div>
            <input type="hidden" name="topic" value={selectedTopic} />

            <div className="contact-topics-block">
              <span className="contact-field-label">Topic</span>
              <div className="contact-topics" role="radiogroup" aria-label="Project topic">
                {topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    role="radio"
                    aria-checked={selectedTopic === topic}
                    className={`contact-topic-pill ${selectedTopic === topic ? 'active' : ''}`}
                    onClick={() => {
                      playClickSound();
                      setSelectedTopic(topic);
                    }}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="contact-form-row">
              <div className="form-group">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handle}
                  placeholder="Your full name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handle}
                  placeholder="your@email.com"
                />
              </div>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="message">Message</label>
                <span className="form-hint">Replies within 24h</span>
              </div>
              <textarea
                id="message"
                name="message"
                rows={4}
                value={form.message}
                onChange={handle}
                placeholder={topicPlaceholders[selectedTopic] || topicPlaceholders.General}
              />
            </div>

            <div className="contact-submit-row">
              <button
                ref={magSubmit.ref}
                {...magSubmit.magneticProps}
                type="submit"
                className="btn btn-primary btn-full"
                style={{ willChange: 'transform' }}
                disabled={submitting}
              >
                {submitting ? 'Sending...' : 'Send Message'}
                {!submitting && (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                )}
              </button>
            </div>
          </form>

          {/* ── Right: Direct Details, One-Click Copy & Links ── */}
          <div className="contact-info reveal-right">
            <button
              type="button"
              className={`info-card info-card--interactive ${copied ? 'is-copied' : ''}`}
              onClick={handleCopyEmail}
              aria-label={`Copy email address ${emailAddress}`}
            >
              <span className="info-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M22 7l-10 6L2 7" />
                </svg>
              </span>
              <div className="info-card-body">
                <strong>Direct Email</strong>
                <p>{emailAddress}</p>
              </div>
              <span className="info-action-chip">
                {copied ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Copied
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="9" y="9" width="13" height="13" rx="2" />
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                    </svg>
                    Copy
                  </>
                )}
              </span>
            </button>

            <div className="info-card">
              <span className="info-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <div className="info-card-body">
                <strong>Location</strong>
                <p>Kathmandu, Nepal · UTC+5:45</p>
              </div>
            </div>

            <div className="info-card">
              <span className="info-icon-box" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" />
                  <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                </svg>
              </span>
              <div className="info-card-body">
                <strong>Availability</strong>
                <p>Internships, Freelance &amp; Full-Time</p>
              </div>
            </div>

            <div className="social-grid">
              {socials.map((s) => (
                <MagneticSocial key={s.name} {...s} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {msgBox && (
        <MessageBox
          type={msgBox.type}
          missing={msgBox.missing}
          errorText={msgBox.errorText}
          onClose={() => setMsgBox(null)}
        />
      )}
    </section>
  );
}
