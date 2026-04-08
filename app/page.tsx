import type { Metadata } from 'next';
import BackgroundSlideshow from '@/components/BackgroundSlideshow';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'James Plant Photography — Portrait Photographer, London & Essex',
  openGraph: {
    url: 'https://jamesplantphotography.co.uk/',
    images: [{ url: 'https://jamesplantphotography.co.uk/api/photo/portraits/DSC00058.jpg', alt: 'Portrait photography by James Plant' }],
  },
  other: {
    'script:ld+json': JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: 'James Plant Photography',
      description: 'Portrait photographer based in Essex, specialising in portraits, maternity, family, newborn and fashion photography across London and Essex.',
      url: 'https://jamesplantphotography.co.uk',
      telephone: '+447545960983',
      email: 'jamesplant@gmail.com',
      address: { '@type': 'PostalAddress', addressRegion: 'Essex', addressCountry: 'GB' },
      areaServed: [
        { '@type': 'City', name: 'London' },
        { '@type': 'AdministrativeArea', name: 'Essex' },
      ],
      serviceType: ['Portrait Photography', 'Maternity Photography', 'Family Photography', 'Newborn Photography', 'Fashion Photography', 'Business Headshots'],
      sameAs: ['https://instagram.com/jamesplantphotography'],
    }),
  },
};

const SPECIALTIES = ['Portraits', 'Maternity', 'Family', 'New Baby', 'Fashion'];

export default function HomePage() {
  return (
    <>
      <BackgroundSlideshow />
      <main className="page">
        <div className="content">
          <ul className="specialties" aria-label="Photographic specialities">
            {SPECIALTIES.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <div className="home-cta">
            <Link href="/gallery" className="home-cta-link">View the gallery</Link>
            <Link href="/booking" className="home-cta-link home-cta-primary">Book a session</Link>
          </div>
        </div>
      </main>
    </>
  );
}
