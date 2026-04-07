/* ============================================================
   JAMES PLANT PHOTOGRAPHY — booking.js
   Form validation + SMTP2GO submission
   ============================================================ */

const form = document.getElementById('booking-form');
const submitBtn = document.getElementById('form-submit');
const formStatus = document.getElementById('form-status');

// SMTP2GO API endpoint — set your API key in the HTML meta tag
// or replace the constant below before deploying
const SMTP2GO_API_KEY = document
  .querySelector('meta[name="smtp2go-key"]')
  ?.getAttribute('content') || '';

const SMTP2GO_SENDER   = 'bookings@jamesplantphotography.co.uk';
const SMTP2GO_RECIPIENT = 'jamesplant@gmail.com';

// ---- Minimum booking date: tomorrow ---------------------------

const dateInput = document.getElementById('field-date');
if (dateInput) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  dateInput.min = tomorrow.toISOString().split('T')[0];
}

// ---- Validation -----------------------------------------------

const validators = {
  'field-name': (v) => v.trim().length >= 2 || 'Please enter your name.',
  'field-email': (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Please enter a valid email address.',
  'field-phone': (v) =>
    v.trim() === '' ||
    /^[\d\s\+\-\(\)]{7,}$/.test(v.trim()) ||
    'Please enter a valid phone number.',
  'field-date': (v) => {
    if (!v) return 'Please select a preferred date.';
    const selected = new Date(v);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selected > today || 'Please select a future date.';
  },
  'field-session': (v) => v !== '' || 'Please select a session type.',
  'field-message': () => true,
};

function validateField(id) {
  const el = document.getElementById(id);
  if (!el) return true;
  const field = el.closest('.form-field');
  const errorEl = field.querySelector('.field-error');
  const result = validators[id]?.(el.value);

  if (result === true) {
    field.classList.remove('has-error');
    return true;
  } else {
    field.classList.add('has-error');
    if (errorEl) errorEl.textContent = result;
    return false;
  }
}

function validateAll() {
  return Object.keys(validators)
    .map(validateField)
    .every(Boolean);
}

// Validate on blur
Object.keys(validators).forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('blur', () => validateField(id));
});

// ---- Submission -----------------------------------------------

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formStatus.className = 'form-status';
  formStatus.style.display = 'none';

  if (!validateAll()) {
    // Focus first invalid field
    const firstError = form.querySelector('.has-error input, .has-error select, .has-error textarea');
    if (firstError) firstError.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';

  const name    = document.getElementById('field-name').value.trim();
  const email   = document.getElementById('field-email').value.trim();
  const phone   = document.getElementById('field-phone').value.trim();
  const date    = document.getElementById('field-date').value;
  const session = document.getElementById('field-session').value;
  const message = document.getElementById('field-message').value.trim();

  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : null,
    `Preferred date: ${date}`,
    `Session type: ${session}`,
    message ? `\nMessage:\n${message}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const res = await fetch('https://api.smtp2go.com/v3/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: SMTP2GO_API_KEY,
        sender: SMTP2GO_SENDER,
        to: [SMTP2GO_RECIPIENT],
        subject: `Booking enquiry — ${session} — ${date}`,
        text_body: body,
      }),
    });

    const json = await res.json();

    if (json.data?.succeeded === 1 || res.ok) {
      formStatus.textContent = 'Your enquiry has been sent. I\'ll be in touch shortly.';
      formStatus.className = 'form-status success';
      form.reset();
    } else {
      throw new Error(json.data?.error || 'Send failed');
    }
  } catch (err) {
    console.error(err);
    formStatus.textContent = 'Something went wrong. Please email me directly at jamesplant@gmail.com';
    formStatus.className = 'form-status error';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Enquiry';
  }
});
