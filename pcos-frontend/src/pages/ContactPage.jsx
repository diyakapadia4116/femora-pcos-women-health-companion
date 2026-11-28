import React, { useState } from 'react';
import { Mail, MapPin, Send, MessageSquare, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import Footer from '../components/Footer';
import StickyActionBar from '../components/StickyActionBar';

export default function ContactPage({ setCurrentRoute, onShowToast }) {
  const [form, setForm] = useState({ name: '', email: '', subject: 'Clinical Inquiry', message: '' });
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sentMsg, setSentMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSentMsg('');

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMsg('Please fill out your name, email address, and message.');
      return;
    }

    setIsSending(true);
    try {
      const res = await api.submitContact(form);
      const confirmation = res?.message || 'Thank you. Your message has been received.';
      setSentMsg(confirmation);
      onShowToast(confirmation);
      setForm({ name: '', email: '', subject: 'Clinical Inquiry', message: '' });
    } catch (err) {
      const msg = err.message || 'Could not send message. Please try again later.';
      setErrorMsg(msg);
      onShowToast(msg, 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-app bg-[#F8FAFC] flex flex-col justify-between">
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10">
        <div className="text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 px-3 py-1 bg-teal-50 rounded-full border border-teal-100">
            Get In Touch
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Contact the Platform Team
          </h1>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Have feedback on tracking tools, report exports, or technical support? Send a note to the team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Contact Info */}
          <div className="lg:col-span-5 min-w-0 bg-teal-800 text-white p-6 sm:p-8 rounded-3xl shadow-lg flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <h2 className="text-xl font-bold">Contact Information</h2>
              <p className="text-xs text-teal-100 leading-relaxed">
                Femora Women's Health Companion Support &amp; Engineering.
              </p>

              <div className="space-y-4 pt-2 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300 shrink-0">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="break-all">support@pcoscompanion.com</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300 shrink-0">
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span>Product Support &amp; Technical Feedback</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300 shrink-0">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span>Department of Computer Science &amp; Engineering</span>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-teal-200/90 pt-4 border-t border-teal-700/60">
              For urgent medical concerns, please contact your healthcare provider directly rather than using this form.
            </div>
          </div>

          {/* Right Message Form */}
          <div className="lg:col-span-7 min-w-0 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="femora-label">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  aria-invalid={Boolean(errorMsg && !form.name.trim())}
                  aria-describedby={errorMsg ? 'contact-error' : undefined}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  className="femora-input"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="femora-label">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  autoComplete="email"
                  enterKeyHint="next"
                  aria-invalid={Boolean(errorMsg && !form.email.trim())}
                  aria-describedby={errorMsg ? 'contact-error' : undefined}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="femora-input"
                />
              </div>

              <div>
                <label htmlFor="contact-subject" className="femora-label">
                  Topic / Subject
                </label>
                <select
                  id="contact-subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="femora-select cursor-pointer"
                >
                  <option value="Clinical Inquiry">Health Content &amp; Accuracy</option>
                  <option value="General Support">General Support</option>
                  <option value="Feature Feedback">Feature Feedback</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="femora-label">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  enterKeyHint="done"
                  aria-invalid={Boolean(errorMsg && !form.message.trim())}
                  aria-describedby={errorMsg ? 'contact-error' : undefined}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Write your feedback or question here..."
                  className="femora-textarea"
                />
              </div>

              {errorMsg && (
                <div id="contact-error" role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {sentMsg && (
                <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{sentMsg}</span>
                </div>
              )}

              <StickyActionBar variant="card">
                <button
                  type="submit"
                  disabled={isSending}
                  aria-busy={isSending}
                  className="femora-btn-primary femora-btn-block min-h-[48px] rounded-xl"
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>Send Message</span>
                </button>
              </StickyActionBar>
            </form>
          </div>
        </div>
      </div>
      <Footer setCurrentRoute={setCurrentRoute} />
    </div>
  );
}
