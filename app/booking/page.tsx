import type { Metadata } from 'next';
import BackgroundSlideshow from '@/components/BackgroundSlideshow';
import BookingForm from '@/components/BookingForm';

export const metadata: Metadata = {
  title: 'Book a Session — James Plant Photography',
  description: 'Book a portrait, maternity, family, newborn or fashion photography session with James Plant in London and Essex.',
};

export default function BookingPage() {
  return (
    <>
      <BackgroundSlideshow />
      <main className="page">
        <div className="content inner-page">
          <p className="section-heading">Book a Session</p>
          <p className="form-intro">
            Whether you have a clear vision or just a vague idea, I&apos;d love to
            hear from you. Share a few details below and I&apos;ll be in touch within
            48 hours to discuss your session and confirm availability.
          </p>
          <BookingForm />
        </div>
      </main>
    </>
  );
}
