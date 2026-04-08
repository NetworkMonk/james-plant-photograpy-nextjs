import type { Metadata } from 'next';
import { Tajawal, Cormorant_Garamond } from 'next/font/google';
import TopBar from '@/components/TopBar';
import '@/styles/globals.css';

const tajawal = Tajawal({
  subsets: ['latin'],
  weight: ['200', '300', '400'],
  variable: '--font-display-loaded',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-body-loaded',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'James Plant Photography — Portrait Photographer, London & Essex',
  description:
    'Portrait photographer based in London and Essex. Specialising in portraits, maternity, family, newborn and fashion photography.',
  openGraph: {
    siteName: 'James Plant Photography',
    locale: 'en_GB',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${tajawal.variable} ${cormorant.variable}`}>
      <body>
        <TopBar />
        {children}
      </body>
    </html>
  );
}
