'use client';

import { useState } from 'react';

const SESSION_TYPES = [
  'Portrait',
  'Maternity',
  'Family',
  'New Baby / Newborn',
  'Fashion',
  'Business Headshots',
  "Other — I'll explain below",
];

type FieldErrors = Record<string, string>;

function validate(form: HTMLFormElement): FieldErrors {
  const errors: FieldErrors = {};
  const name    = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
  const email   = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
  const phone   = (form.elements.namedItem('phone') as HTMLInputElement).value.trim();
  const date    = (form.elements.namedItem('date') as HTMLInputElement).value;
  const session = (form.elements.namedItem('session') as unknown as HTMLSelectElement).value;

  if (name.length < 2)            errors.name    = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
  if (phone && !/^[\d\s+\-()]{7,}$/.test(phone)) errors.phone = 'Please enter a valid phone number.';
  if (!date)                      errors.date    = 'Please select a preferred date.';
  else if (new Date(date) <= new Date()) errors.date = 'Please select a future date.';
  if (!session)                   errors.session = 'Please select a session type.';

  return errors;
}

export default function BookingForm() {
  const [errors, setErrors]   = useState<FieldErrors>({});
  const [status, setStatus]   = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      const first = form.querySelector<HTMLElement>('[data-error]');
      first?.focus();
      return;
    }

    setStatus('sending');
    const data = Object.fromEntries(new FormData(form));

    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setStatus('success');
        setMessage("Your enquiry has been sent. I'll be in touch shortly.");
        form.reset();
      } else {
        throw new Error('Failed');
      }
    } catch {
      setStatus('error');
      setMessage('Something went wrong. Please email me directly at jamesplant@gmail.com');
    }
  }

  const today = new Date();
  today.setDate(today.getDate() + 1);
  const minDate = today.toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className={`form-field${errors.name ? ' has-error' : ''}`}>
          <label htmlFor="field-name">Name <span aria-hidden>*</span></label>
          <input type="text" id="field-name" name="name" autoComplete="name" placeholder="Your full name" required />
          {errors.name && <span className="field-error" role="alert">{errors.name}</span>}
        </div>

        <div className={`form-field${errors.email ? ' has-error' : ''}`}>
          <label htmlFor="field-email">Email <span aria-hidden>*</span></label>
          <input type="email" id="field-email" name="email" autoComplete="email" placeholder="your@email.com" required />
          {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
        </div>

        <div className={`form-field${errors.phone ? ' has-error' : ''}`}>
          <label htmlFor="field-phone">Phone <span style={{ opacity: 0.5 }}>(optional)</span></label>
          <input type="tel" id="field-phone" name="phone" autoComplete="tel" placeholder="07700 000 000" />
          {errors.phone && <span className="field-error" role="alert">{errors.phone}</span>}
        </div>

        <div className={`form-field${errors.date ? ' has-error' : ''}`}>
          <label htmlFor="field-date">Preferred Date <span aria-hidden>*</span></label>
          <input type="date" id="field-date" name="date" min={minDate} required />
          {errors.date && <span className="field-error" role="alert">{errors.date}</span>}
        </div>

        <div className={`form-field full${errors.session ? ' has-error' : ''}`}>
          <label htmlFor="field-session">Session Type <span aria-hidden>*</span></label>
          <select id="field-session" name="session" required>
            <option value="">Select a session type</option>
            {SESSION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {errors.session && <span className="field-error" role="alert">{errors.session}</span>}
        </div>

        <div className="form-field full">
          <label htmlFor="field-message">Message <span style={{ opacity: 0.5 }}>(optional)</span></label>
          <textarea id="field-message" name="message" placeholder="Any additional details about what you have in mind…" rows={4} />
        </div>

        <div className="form-submit full">
          <button type="submit" className="btn-submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Send Enquiry'}
          </button>
        </div>
      </div>

      {status !== 'idle' && status !== 'sending' && (
        <p className={`form-status ${status}`} aria-live="polite">{message}</p>
      )}
    </form>
  );
}
