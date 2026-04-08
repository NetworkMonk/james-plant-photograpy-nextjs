'use client';

import Link from 'next/link';
import { useState } from 'react';
import NavOverlay from './NavOverlay';

export default function TopBar() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <>
      <NavOverlay open={navOpen} onClose={() => setNavOpen(false)} />
      <header className="topbar">
        <Link href="/" className="wordmark" aria-label="James Plant Photography — Home">
          James Plant <span>Photography</span>
        </Link>
        <button
          className={`nav-trigger${navOpen ? ' open' : ''}`}
          id="nav-trigger"
          aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={navOpen}
          aria-controls="nav-overlay"
          onClick={() => setNavOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>
    </>
  );
}
