import type { Metadata } from 'next';
import BackgroundSlideshow from '@/components/BackgroundSlideshow';

export const metadata: Metadata = {
  title: 'Contact — James Plant Photography',
  description: 'Get in touch with James Plant Photography. Email, Instagram or WhatsApp.',
};

export default function ContactPage() {
  return (
    <>
      <BackgroundSlideshow />
      <main className="page">
        <div className="content inner-page">
          <p className="section-heading">Contact</p>
          <p className="form-intro">
            Happy to answer any questions before you commit to booking.
            I typically respond within 24 hours.
          </p>
          <div className="contact-links">
            <a href="mailto:jamesplant@gmail.com" className="contact-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
              </svg>
              <div>
                <span className="contact-link-label">Email</span>
                <span className="contact-link-value">jamesplant@gmail.com</span>
              </div>
            </a>
            <a href="https://instagram.com/jamesplantphotography" target="_blank" rel="noopener noreferrer" className="contact-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
              </svg>
              <div>
                <span className="contact-link-label">Instagram</span>
                <span className="contact-link-value">@jamesplantphotography</span>
              </div>
            </a>
            <a href="https://wa.me/+447545960983" target="_blank" rel="noopener noreferrer" className="contact-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <div>
                <span className="contact-link-label">WhatsApp</span>
                <span className="contact-link-value">07545 960 983</span>
              </div>
            </a>
          </div>
        </div>
      </main>
    </>
  );
}
