import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin — James Plant Photography' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: '100dvh',
      background: 'var(--surface)',
      color: 'var(--white)',
      fontFamily: 'var(--font-display)',
      display: 'flex',
    }}>
      <aside style={{
        width: '220px',
        flexShrink: 0,
        background: 'rgba(255,255,255,0.03)',
        borderRight: '1px solid var(--glass-border)',
        padding: '2rem 0',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
      }}>
        <div style={{ padding: '0 1.5rem 2rem', fontSize: '0.7rem', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--gold)' }}>
          Admin
        </div>
        {[
          { href: '/admin',             label: 'Dashboard' },
          { href: '/admin/collections', label: 'Collections' },
          { href: '/admin/photos',      label: 'Photos' },
          { href: '/',                  label: '← View site' },
        ].map(({ href, label }) => (
          <Link key={href} href={href} style={{
            display: 'block',
            padding: '0.6rem 1.5rem',
            fontSize: '0.78rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--white-dim)',
            transition: 'color 0.2s',
          }}>
            {label}
          </Link>
        ))}
      </aside>
      <main style={{ flex: 1, padding: '3rem', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  );
}
