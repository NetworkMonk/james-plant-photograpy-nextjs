# Next.js + Cloudflare D1/R2 Rebuild Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the existing flat HTML photography portfolio to Next.js 15 (App Router) with Cloudflare D1 for metadata, R2 for photo storage, and a protected admin UI for managing collections and photos — preserving the existing design system exactly.

**Architecture:** Server components fetch gallery/slideshow data from D1 and render photo grids at request time (SEO-friendly, no client fetch). Client components handle interactive UI: nav overlay, lightbox, collection filtering, slideshow. Admin routes are protected by Cloudflare Access JWT validation in middleware. Photos are stored in R2 and served through a Next.js proxy route.

**Tech Stack:** Next.js 15 (App Router, TypeScript), `@opennextjs/cloudflare`, Cloudflare D1 (SQLite), Cloudflare R2, Cloudflare Access (admin auth), SMTP2GO (booking emails), Tajawal + Cormorant Garamond (Google Fonts), custom CSS (ported 1:1 from existing design system).

---

## Design System Reference

These tokens are used throughout. Do not deviate.

```css
--black:        #080808;
--surface:      #111111;
--glass-bg:     rgba(8, 8, 8, 0.30);
--glass-border: rgba(255, 255, 255, 0.07);
--white:        #e8e4dc;
--white-dim:    rgba(232, 228, 220, 0.55);
--white-faint:  rgba(232, 228, 220, 0.15);
--gold:         #b8a98a;
--gold-dim:     rgba(184, 169, 138, 0.45);
--font-display: 'Tajawal', sans-serif;   /* wordmark, nav, labels, headings */
--font-body:    'Cormorant Garamond', serif; /* body text, paragraphs */
--ease-out:     cubic-bezier(0.16, 1, 0.3, 1);
--ease-in:      cubic-bezier(0.7, 0, 0.84, 0);
```

Nav overlay: `background: rgba(8,8,8,0.88); backdrop-filter: blur(28px) saturate(150%)`.
Inner page content panel (about/contact/booking): `background: rgba(8,8,8,0.62); backdrop-filter: blur(28px) saturate(140%); border-top/left: 1px solid var(--glass-border)`.

---

## File Structure

```
/
├── app/
│   ├── layout.tsx                        # Root layout: fonts, shared meta, TopBar, NavOverlay
│   ├── page.tsx                          # Home: fullscreen slideshow + specialties list
│   ├── gallery/page.tsx                  # Gallery: server-renders photo grid from D1
│   ├── about/page.tsx                    # About: inner-page glass panel
│   ├── contact/page.tsx                  # Contact: inner-page glass panel
│   ├── booking/page.tsx                  # Booking: form page
│   ├── admin/
│   │   ├── layout.tsx                    # Admin shell (sidebar nav)
│   │   ├── page.tsx                      # Dashboard: photo/collection counts
│   │   ├── collections/page.tsx          # Collections CRUD
│   │   └── photos/page.tsx               # Upload, assign, slideshow toggle
│   └── api/
│       ├── photo/[...key]/route.ts       # Proxy photos from R2
│       ├── slideshow/route.ts            # GET slideshow photo keys
│       ├── booking/route.ts              # POST booking email via SMTP2GO
│       └── admin/
│           ├── collections/route.ts      # GET all, POST new
│           ├── collections/[id]/route.ts # PATCH label/order, DELETE
│           ├── photos/route.ts           # GET all, POST upload to R2
│           └── photos/[id]/route.ts     # PATCH assign/slideshow, DELETE
├── components/
│   ├── TopBar.tsx                        # 'use client' — wordmark + hamburger trigger
│   ├── NavOverlay.tsx                    # 'use client' — fullscreen nav, active link
│   ├── BackgroundSlideshow.tsx           # 'use client' — fetches /api/slideshow, cycles slides
│   ├── GalleryClient.tsx                 # 'use client' — collection tab filtering + lightbox
│   └── BookingForm.tsx                   # 'use client' — form state, validation, submit
├── lib/
│   ├── types.ts                          # Collection, Photo, PhotoWithCollection
│   ├── db.ts                             # getCloudflareContext() query helpers
│   └── r2.ts                             # upload, get, delete helpers
├── styles/
│   └── globals.css                       # Full design system (ported 1:1 from src/css/main.css)
├── db/
│   ├── schema.sql                        # D1 CREATE TABLE statements
│   └── seed.sql                          # Initial 5 collections
├── middleware.ts                          # Cloudflare Access JWT check for /admin + /api/admin
├── wrangler.toml                          # D1 + R2 bindings
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## Task 1: Scaffold Next.js project and install dependencies

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `wrangler.toml`

- [ ] **Step 1: Remove flat-HTML build artefacts, keep public assets and docs**

```bash
# From repo root — preserve public/img and docs/plans, remove old tooling
rm -f build.js
rm -rf src node_modules package-lock.json
# Keep: public/ (photos, favicon, _headers, data/), docs/
```

- [ ] **Step 2: Bootstrap Next.js 15 project**

```bash
npx create-next-app@latest . \
  --typescript \
  --app \
  --no-tailwind \
  --no-src-dir \
  --import-alias "@/*" \
  --no-eslint
```

When prompted about existing files (public/, .gitignore), choose to keep existing.

- [ ] **Step 3: Install Cloudflare and runtime dependencies**

```bash
npm install @opennextjs/cloudflare
npm install --save-dev wrangler @cloudflare/workers-types
```

- [ ] **Step 4: Write `wrangler.toml`**

```toml
name = "james-plant-photography"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat"]

pages_build_output_dir = ".vercel/output/static"

[[d1_databases]]
binding = "DB"
database_name = "james-plant-photography"
database_id = "REPLACE_WITH_YOUR_D1_ID"

[[r2_buckets]]
binding = "PHOTOS"
bucket_name = "james-plant-photography-photos"

[vars]
SMTP2GO_SENDER = "bookings@jamesplantphotography.co.uk"
SMTP2GO_RECIPIENT = "jamesplant@gmail.com"
```

- [ ] **Step 5: Write `next.config.ts`**

```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true, // R2-served images are handled by our proxy route
  },
};

export default nextConfig;
```

- [ ] **Step 6: Update `package.json` scripts**

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "cf:build": "opennextjs-cloudflare build",
    "cf:preview": "opennextjs-cloudflare build && wrangler pages dev",
    "cf:deploy": "opennextjs-cloudflare build && wrangler pages deploy",
    "db:migrate": "wrangler d1 execute james-plant-photography --file=db/schema.sql",
    "db:seed": "wrangler d1 execute james-plant-photography --file=db/seed.sql",
    "db:migrate:local": "wrangler d1 execute james-plant-photography --local --file=db/schema.sql",
    "db:seed:local": "wrangler d1 execute james-plant-photography --local --file=db/seed.sql"
  }
}
```

- [ ] **Step 7: Update `tsconfig.json` to include Cloudflare Workers types**

Add to `compilerOptions`:
```json
{
  "compilerOptions": {
    "types": ["@cloudflare/workers-types"]
  }
}
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 15 with Cloudflare adapter"
```

---

## Task 2: Database schema and types

**Files:**
- Create: `db/schema.sql`, `db/seed.sql`, `lib/types.ts`

- [ ] **Step 1: Write `db/schema.sql`**

```sql
CREATE TABLE IF NOT EXISTS collections (
  id          TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  sort_order  INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  r2_key        TEXT NOT NULL UNIQUE,
  collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
  sort_order    INTEGER DEFAULT 0,
  in_slideshow  INTEGER DEFAULT 0 CHECK (in_slideshow IN (0, 1)),
  alt_text      TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_photos_collection
  ON photos(collection_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_photos_slideshow
  ON photos(in_slideshow);
```

- [ ] **Step 2: Write `db/seed.sql`**

```sql
INSERT OR IGNORE INTO collections (id, label, sort_order) VALUES
  ('portraits', 'Portraits', 0),
  ('maternity', 'Maternity', 1),
  ('family',    'Family',    2),
  ('newborn',   'New Baby',  3),
  ('fashion',   'Fashion',   4);
```

- [ ] **Step 3: Write `lib/types.ts`**

```typescript
export type Collection = {
  id: string;
  label: string;
  sort_order: number;
  created_at: string;
};

export type Photo = {
  id: string;
  r2_key: string;
  collection_id: string | null;
  sort_order: number;
  in_slideshow: 0 | 1;
  alt_text: string | null;
  created_at: string;
};

export type PhotoWithCollection = Photo & {
  collection_label: string | null;
};

export type CollectionWithPhotos = Collection & {
  photos: Photo[];
};
```

- [ ] **Step 4: Apply schema locally for development**

```bash
npm run db:migrate:local
npm run db:seed:local
```

Expected output: `Successfully applied 1 migration` for each command.

- [ ] **Step 5: Commit**

```bash
git add db/ lib/types.ts
git commit -m "feat: D1 schema, seed data, TypeScript types"
```

---

## Task 3: Cloudflare binding helpers

**Files:**
- Create: `lib/db.ts`, `lib/r2.ts`

- [ ] **Step 1: Write `lib/db.ts`**

```typescript
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { Collection, Photo, PhotoWithCollection } from './types';

async function getDB() {
  const { env } = await getCloudflareContext();
  return env.DB as D1Database;
}

export async function getCollections(): Promise<Collection[]> {
  const db = await getDB();
  const { results } = await db
    .prepare('SELECT * FROM collections ORDER BY sort_order ASC')
    .all<Collection>();
  return results;
}

export async function getPhotosByCollection(
  collectionId: string
): Promise<Photo[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(
      'SELECT * FROM photos WHERE collection_id = ? ORDER BY sort_order ASC'
    )
    .bind(collectionId)
    .all<Photo>();
  return results;
}

export async function getAllPhotosWithCollections(): Promise<PhotoWithCollection[]> {
  const db = await getDB();
  const { results } = await db
    .prepare(`
      SELECT p.*, c.label as collection_label
      FROM photos p
      LEFT JOIN collections c ON p.collection_id = c.id
      ORDER BY c.sort_order ASC, p.sort_order ASC
    `)
    .all<PhotoWithCollection>();
  return results;
}

export async function getSlideshowPhotos(): Promise<Photo[]> {
  const db = await getDB();
  const { results } = await db
    .prepare('SELECT * FROM photos WHERE in_slideshow = 1 ORDER BY RANDOM()')
    .all<Photo>();
  return results;
}

export async function createCollection(
  id: string,
  label: string,
  sortOrder: number
): Promise<void> {
  const db = await getDB();
  await db
    .prepare(
      'INSERT INTO collections (id, label, sort_order) VALUES (?, ?, ?)'
    )
    .bind(id, label, sortOrder)
    .run();
}

export async function updateCollection(
  id: string,
  label: string
): Promise<void> {
  const db = await getDB();
  await db
    .prepare('UPDATE collections SET label = ? WHERE id = ?')
    .bind(label, id)
    .run();
}

export async function deleteCollection(id: string): Promise<void> {
  const db = await getDB();
  await db
    .prepare('DELETE FROM collections WHERE id = ?')
    .bind(id)
    .run();
}

export async function createPhoto(
  id: string,
  r2Key: string,
  collectionId: string | null,
  altText: string | null,
  sortOrder: number
): Promise<void> {
  const db = await getDB();
  await db
    .prepare(
      'INSERT INTO photos (id, r2_key, collection_id, alt_text, sort_order) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(id, r2Key, collectionId, altText, sortOrder)
    .run();
}

export async function updatePhoto(
  id: string,
  fields: Partial<Pick<Photo, 'collection_id' | 'in_slideshow' | 'alt_text' | 'sort_order'>>
): Promise<void> {
  const db = await getDB();
  const sets = Object.keys(fields)
    .map((k) => `${k} = ?`)
    .join(', ');
  const values = [...Object.values(fields), id];
  await db
    .prepare(`UPDATE photos SET ${sets} WHERE id = ?`)
    .bind(...values)
    .run();
}

export async function deletePhoto(id: string): Promise<string | null> {
  const db = await getDB();
  const photo = await db
    .prepare('SELECT r2_key FROM photos WHERE id = ?')
    .bind(id)
    .first<{ r2_key: string }>();
  if (!photo) return null;
  await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
  return photo.r2_key;
}
```

- [ ] **Step 2: Write `lib/r2.ts`**

```typescript
import { getCloudflareContext } from '@opennextjs/cloudflare';

async function getBucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext();
  return env.PHOTOS as R2Bucket;
}

export async function uploadPhoto(
  key: string,
  body: ArrayBuffer,
  contentType: string
): Promise<void> {
  const bucket = await getBucket();
  await bucket.put(key, body, {
    httpMetadata: { contentType },
  });
}

export async function getPhoto(
  key: string
): Promise<R2ObjectBody | null> {
  const bucket = await getBucket();
  return bucket.get(key);
}

export async function deletePhotoFromR2(key: string): Promise<void> {
  const bucket = await getBucket();
  await bucket.delete(key);
}
```

- [ ] **Step 3: Commit**

```bash
git add lib/
git commit -m "feat: D1 and R2 binding helpers"
```

---

## Task 4: Middleware (Cloudflare Access auth)

**Files:**
- Create: `middleware.ts`

- [ ] **Step 1: Write `middleware.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // In local dev, skip auth so admin is accessible without Cloudflare Access
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.next();
  }

  // Cloudflare Access injects CF_Authorization cookie after validating the JWT.
  // The Access policy itself blocks unauthenticated requests before they reach
  // the app — this check is defence-in-depth for direct origin access.
  const cfAuth = request.cookies.get('CF_Authorization');
  if (!cfAuth?.value) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
```

- [ ] **Step 2: Commit**

```bash
git add middleware.ts
git commit -m "feat: Cloudflare Access middleware for admin routes"
```

---

## Task 5: Design system CSS

**Files:**
- Create: `styles/globals.css`

- [ ] **Step 1: Write `styles/globals.css`**

Port the full existing `src/css/main.css` from the flat HTML project verbatim. The file is at `src/css/main.css` in the git history on `2026-rebuild-html` branch — read it and copy it exactly. Key sections to preserve:
- CSS custom properties (design tokens)
- Reset
- Background slideshow (`.bg-slideshow`, `.bg-slide`, `.bg-overlay`)
- Page structure (`.page`, `.content`, `.topbar`, `.wordmark`)
- Nav trigger and overlay (`.nav-trigger`, `.nav-overlay`, `.nav-list`)
- Home specialties list (`.specialties`, `.home-cta`)
- Gallery page (`.gallery-page`, `.gallery-header`, `.collection-tabs`, `.gallery-grid`, `.gallery-item`)
- Lightbox (`.lightbox`, `.lightbox-arrow`, `.lightbox-counter`)
- About page (`.about-content`, `.profile-img`, `.about-text`, `.about-meta`)
- Contact page (`.contact-links`, `.contact-link`)
- Booking / forms (`.form-intro`, `.form-grid`, `.form-field`, `.btn-submit`)
- Section heading (`.section-heading`)
- Inner page overrides (`body.inner-page .content`, `body.inner-page .about-text p`, etc.)
- Keyframe animations (`fade-in`, `fade-up`, `nav-item-in`)
- Reduced motion media query

Remove the `@import url(...)` Google Fonts line — fonts will be loaded via `next/font/google` in the layout instead.

- [ ] **Step 2: Commit**

```bash
git add styles/globals.css
git commit -m "feat: port design system CSS"
```

---

## Task 6: Root layout and shared components

**Files:**
- Create: `app/layout.tsx`, `components/TopBar.tsx`, `components/NavOverlay.tsx`, `components/BackgroundSlideshow.tsx`

- [ ] **Step 1: Write `components/NavOverlay.tsx`**

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const NAV_ITEMS = [
  { href: '/',        label: 'Home' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/about',   label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/booking', label: 'Book a Session' },
];

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function NavOverlay({ open, onClose }: Props) {
  const pathname = usePathname();

  // Close on route change
  useEffect(() => { onClose(); }, [pathname]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <nav
      className={`nav-overlay${open ? ' open' : ''}`}
      id="nav-overlay"
      aria-label="Main navigation"
    >
      <ul className="nav-list">
        {NAV_ITEMS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className={pathname === href ? 'active' : ''}
              onClick={onClose}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

- [ ] **Step 2: Write `components/TopBar.tsx`**

```tsx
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
```

- [ ] **Step 3: Write `components/BackgroundSlideshow.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';

export default function BackgroundSlideshow() {
  const [keys, setKeys] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetch('/api/slideshow')
      .then((r) => r.json())
      .then((data: { keys: string[] }) => {
        // Shuffle
        const shuffled = [...data.keys].sort(() => Math.random() - 0.5);
        setKeys(shuffled);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (keys.length < 2) return;
    timerRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % keys.length);
    }, 10000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [keys]);

  if (keys.length === 0) return null;

  return (
    <>
      <div className="bg-slideshow" aria-hidden="true">
        {keys.map((key, i) => (
          <div
            key={key}
            className={`bg-slide${i === current ? ' active' : ''}`}
            style={{ backgroundImage: `url('/api/photo/${key}')` }}
          />
        ))}
      </div>
      <div className="bg-overlay" aria-hidden="true" />
    </>
  );
}
```

- [ ] **Step 4: Write `app/layout.tsx`**

```tsx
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
```

Update `globals.css` font family references to use the Next.js font variables:
```css
--font-display: var(--font-display-loaded, 'Tajawal', sans-serif);
--font-body:    var(--font-body-loaded, 'Cormorant Garamond', serif);
```

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx components/
git commit -m "feat: root layout, TopBar, NavOverlay, BackgroundSlideshow components"
```

---

## Task 7: Slideshow API route

**Files:**
- Create: `app/api/slideshow/route.ts`

- [ ] **Step 1: Write `app/api/slideshow/route.ts`**

```typescript
import { NextResponse } from 'next/server';
import { getSlideshowPhotos } from '@/lib/db';

export const runtime = 'edge';

export async function GET() {
  try {
    const photos = await getSlideshowPhotos();
    const keys = photos.map((p) => p.r2_key);
    return NextResponse.json({ keys });
  } catch {
    return NextResponse.json({ keys: [] });
  }
}
```

- [ ] **Step 2: Write `app/api/photo/[...key]/route.ts`**

```typescript
import { getPhoto } from '@/lib/r2';

export const runtime = 'edge';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key } = await params;
  const r2Key = key.join('/');
  const object = await getPhoto(r2Key);

  if (!object) {
    return new Response('Not found', { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  return new Response(object.body, { headers });
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/
git commit -m "feat: slideshow and R2 photo proxy API routes"
```

---

## Task 8: Home page

**Files:**
- Create: `app/page.tsx`

- [ ] **Step 1: Write `app/page.tsx`**

```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "feat: home page"
```

---

## Task 9: Gallery page

**Files:**
- Create: `app/gallery/page.tsx`, `components/GalleryClient.tsx`

- [ ] **Step 1: Write `components/GalleryClient.tsx`**

```tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { PhotoWithCollection } from '@/lib/types';
import type { Collection } from '@/lib/types';

type Props = {
  collections: Collection[];
  photos: PhotoWithCollection[];
};

export default function GalleryClient({ collections, photos }: Props) {
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered = activeCollection === 'all'
    ? photos
    : photos.filter((p) => p.collection_id === activeCollection);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    document.body.style.overflow = '';
  }, []);

  const prev = useCallback(() => {
    setLightboxIndex((i) => i === null ? null : (i - 1 + filtered.length) % filtered.length);
  }, [filtered.length]);

  const next = useCallback(() => {
    setLightboxIndex((i) => i === null ? null : (i + 1) % filtered.length);
  }, [filtered.length]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape')     closeLightbox();
      if (e.key === 'ArrowLeft')  prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [lightboxIndex, closeLightbox, prev, next]);

  // Touch swipe
  let touchStartX = 0;
  const onTouchStart = (e: React.TouchEvent) => { touchStartX = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const delta = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 50) delta > 0 ? next() : prev();
  };

  const currentPhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <>
      <div className="gallery-header">
        <div className="collection-tabs" role="tablist" aria-label="Photo collections">
          <button
            className={`tab-btn${activeCollection === 'all' ? ' active' : ''}`}
            data-collection="all"
            role="tab"
            aria-selected={activeCollection === 'all'}
            onClick={() => setActiveCollection('all')}
          >
            All
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              className={`tab-btn${activeCollection === col.id ? ' active' : ''}`}
              data-collection={col.id}
              role="tab"
              aria-selected={activeCollection === col.id}
              onClick={() => setActiveCollection(col.id)}
            >
              {col.label}
            </button>
          ))}
        </div>
      </div>

      <main>
        <div className="gallery-grid" id="gallery-grid" role="list" aria-label="Photo gallery">
          {filtered.length === 0 && (
            <p className="gallery-empty">No photos in this collection yet.</p>
          )}
          {filtered.map((photo, i) => (
            <button
              key={photo.id}
              className="gallery-item"
              data-collection={photo.collection_id ?? ''}
              aria-label={photo.alt_text ?? `${photo.collection_label ?? 'Photography'} by James Plant`}
              role="listitem"
              onClick={() => openLightbox(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/photo/${photo.r2_key}`}
                alt={photo.alt_text ?? `${photo.collection_label ?? 'Photography'} by James Plant`}
                loading={i < 6 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </button>
          ))}
        </div>
      </main>

      {/* Lightbox */}
      <div
        className={`lightbox${currentPhoto ? ' open' : ''}`}
        id="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        onClick={(e) => { if (e.target === e.currentTarget) closeLightbox(); }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button className="lightbox-close" onClick={closeLightbox} aria-label="Close photo viewer">
          Close
        </button>
        <button className="lightbox-arrow prev" onClick={prev} aria-label="Previous photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div className="lightbox-img-wrap">
          {currentPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/photo/${currentPhoto.r2_key}`}
              alt={currentPhoto.alt_text ?? 'Photography by James Plant'}
            />
          )}
        </div>
        <button className="lightbox-arrow next" onClick={next} aria-label="Next photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
        <div className="lightbox-counter" aria-live="polite">
          {lightboxIndex !== null ? `${lightboxIndex + 1} / ${filtered.length}` : ''}
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Write `app/gallery/page.tsx`**

```tsx
import type { Metadata } from 'next';
import { getCollections, getAllPhotosWithCollections } from '@/lib/db';
import GalleryClient from '@/components/GalleryClient';

export const metadata: Metadata = {
  title: 'Gallery — James Plant Photography',
  description: 'Browse portraits, maternity, family, newborn and fashion photography by James Plant, London and Essex.',
};

export default async function GalleryPage() {
  const [collections, photos] = await Promise.all([
    getCollections(),
    getAllPhotosWithCollections(),
  ]);

  return (
    <div className="gallery-page">
      <GalleryClient collections={collections} photos={photos} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/gallery/ components/GalleryClient.tsx
git commit -m "feat: gallery page with server-rendered photos and client lightbox"
```

---

## Task 10: About, Contact, and Booking pages

**Files:**
- Create: `app/about/page.tsx`, `app/contact/page.tsx`, `app/booking/page.tsx`, `components/BookingForm.tsx`, `app/api/booking/route.ts`

- [ ] **Step 1: Write `app/about/page.tsx`**

```tsx
import type { Metadata } from 'next';
import BackgroundSlideshow from '@/components/BackgroundSlideshow';

export const metadata: Metadata = {
  title: 'About — James Plant Photography',
  description: 'James Plant is an experienced portrait photographer based in Essex, working across London and Essex.',
};

export default function AboutPage() {
  return (
    <>
      <BackgroundSlideshow />
      <main className="page">
        <div className="content inner-page">
          <p className="section-heading">About</p>
          <div className="about-content">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/photo/profile-photo.jpg"
              alt="James Plant, portrait photographer"
              className="profile-img"
              width={144}
              height={176}
            />
            <div className="about-text">
              <p><strong>Thank you</strong> for taking the time to look at my site.</p>
              <p>
                I am an experienced portrait photographer with 5+ years of experience.
                I take real pride in the quality of my work and genuinely enjoy
                working closely with each client to get the best from every session.
              </p>
              <p>
                I work with both studio and natural light, and can deliver
                professional business headshots, creative modelling portfolios,
                maternity and family portraits, and fashion photography.
              </p>
              <p>
                Please enjoy the selection of work in the gallery, and get in
                touch if you have any questions or would like to book a session.
              </p>
              <div className="about-meta">
                <strong>James Plant</strong>
                <p>Premium Portrait Photographer &mdash; Essex, UK</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
```

Note: the `inner-page` class needs to move from `<body>` to `.content` in the CSS. Update `globals.css` to replace `body.inner-page .content` with `.content.inner-page`, and update all `body.inner-page` selectors to `.inner-page` (applied directly to `.content`).

- [ ] **Step 2: Write `app/contact/page.tsx`**

```tsx
import type { Metadata } from 'next';
import BackgroundSlideshow from '@/components/BackgroundSlideshow';

export const metadata: Metadata = {
  title: 'Contact — James Plant Photography',
  description: 'Get in touch with James Plant Photography. Email, Instagram or WhatsApp.',
};

const ENVELOPE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;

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
```

- [ ] **Step 3: Write `components/BookingForm.tsx`**

```tsx
'use client';

import { useState } from 'react';

const SESSION_TYPES = [
  'Portrait',
  'Maternity',
  'Family',
  'New Baby / Newborn',
  'Fashion',
  'Business Headshots',
  'Other — I\'ll explain below',
];

type FieldErrors = Record<string, string>;

function validate(form: HTMLFormElement): FieldErrors {
  const errors: FieldErrors = {};
  const name    = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
  const email   = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
  const phone   = (form.elements.namedItem('phone') as HTMLInputElement).value.trim();
  const date    = (form.elements.namedItem('date') as HTMLInputElement).value;
  const session = (form.elements.namedItem('session') as HTMLSelectElement).value;

  if (name.length < 2)            errors.name    = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
  if (phone && !/^[\d\s\+\-\(\)]{7,}$/.test(phone)) errors.phone = 'Please enter a valid phone number.';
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
```

- [ ] **Step 4: Write `app/api/booking/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const { env } = await (await import('@opennextjs/cloudflare')).getCloudflareContext();
  const { name, email, phone, date, session, message } = await req.json();

  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : null,
    `Preferred date: ${date}`,
    `Session type: ${session}`,
    message ? `\nMessage:\n${message}` : null,
  ].filter(Boolean).join('\n');

  const apiKey = (env as Record<string, string>).SMTP2GO_API_KEY ?? '';
  const sender = (env as Record<string, string>).SMTP2GO_SENDER ?? '';
  const recipient = (env as Record<string, string>).SMTP2GO_RECIPIENT ?? '';

  const res = await fetch('https://api.smtp2go.com/v3/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      sender,
      to: [recipient],
      subject: `Booking enquiry — ${session} — ${date}`,
      text_body: body,
    }),
  });

  const json = await res.json() as { data?: { succeeded?: number } };
  if (json.data?.succeeded === 1) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false }, { status: 500 });
}
```

Add `SMTP2GO_API_KEY` to `wrangler.toml` vars:
```toml
[vars]
SMTP2GO_API_KEY = "YOUR_SMTP2GO_API_KEY"
SMTP2GO_SENDER = "bookings@jamesplantphotography.co.uk"
SMTP2GO_RECIPIENT = "jamesplant@gmail.com"
```

- [ ] **Step 5: Write `app/booking/page.tsx`**

```tsx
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
```

- [ ] **Step 6: Commit**

```bash
git add app/about/ app/contact/ app/booking/ components/BookingForm.tsx app/api/booking/
git commit -m "feat: about, contact, booking pages and booking API route"
```

---

## Task 11: Admin layout and dashboard

**Files:**
- Create: `app/admin/layout.tsx`, `app/admin/page.tsx`

- [ ] **Step 1: Write `app/admin/layout.tsx`**

```tsx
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
```

- [ ] **Step 2: Write `app/admin/page.tsx`**

```tsx
import { getCollections, getAllPhotosWithCollections } from '@/lib/db';

export default async function AdminDashboard() {
  const [collections, photos] = await Promise.all([
    getCollections(),
    getAllPhotosWithCollections(),
  ]);

  const slideshowCount = photos.filter((p) => p.in_slideshow).length;
  const unassigned     = photos.filter((p) => !p.collection_id).length;

  const stats = [
    { label: 'Collections',         value: collections.length },
    { label: 'Total photos',        value: photos.length },
    { label: 'In slideshow',        value: slideshowCount },
    { label: 'Unassigned photos',   value: unassigned },
  ];

  return (
    <div>
      <h1 style={{ fontWeight: 200, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '2rem', fontSize: '1.5rem' }}>
        Dashboard
      </h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem' }}>
        {stats.map(({ label, value }) => (
          <div key={label} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', padding: '1.5rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 200, color: 'var(--gold)' }}>{value}</div>
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--white-dim)', marginTop: '0.5rem' }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/admin/layout.tsx app/admin/page.tsx
git commit -m "feat: admin layout and dashboard"
```

---

## Task 12: Admin Collections CRUD

**Files:**
- Create: `app/api/admin/collections/route.ts`, `app/api/admin/collections/[id]/route.ts`, `app/admin/collections/page.tsx`

- [ ] **Step 1: Write `app/api/admin/collections/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getCollections, createCollection } from '@/lib/db';

export const runtime = 'edge';

export async function GET() {
  const collections = await getCollections();
  return NextResponse.json(collections);
}

export async function POST(req: NextRequest) {
  const { id, label, sort_order } = await req.json();
  if (!id || !label) return NextResponse.json({ error: 'id and label required' }, { status: 400 });
  await createCollection(id, label, sort_order ?? 0);
  return NextResponse.json({ ok: true }, { status: 201 });
}
```

- [ ] **Step 2: Write `app/api/admin/collections/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { updateCollection, deleteCollection } from '@/lib/db';

export const runtime = 'edge';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { label } = await req.json();
  await updateCollection(id, label);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteCollection(id);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Write `app/admin/collections/page.tsx`**

```tsx
'use client';

import { useEffect, useState } from 'react';
import type { Collection } from '@/lib/types';

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [newId, setNewId]       = useState('');
  const [saving, setSaving]     = useState(false);

  async function load() {
    const res = await fetch('/api/admin/collections');
    setCollections(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function addCollection() {
    if (!newId || !newLabel) return;
    setSaving(true);
    await fetch('/api/admin/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: newId, label: newLabel, sort_order: collections.length }),
    });
    setNewId('');
    setNewLabel('');
    await load();
    setSaving(false);
  }

  async function deleteCollection(id: string) {
    if (!confirm(`Delete collection "${id}"? Photos will become unassigned.`)) return;
    await fetch(`/api/admin/collections/${id}`, { method: 'DELETE' });
    await load();
  }

  async function updateLabel(id: string, label: string) {
    await fetch(`/api/admin/collections/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label }),
    });
    await load();
  }

  const inputStyle = {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--glass-border)',
    color: 'var(--white)',
    padding: '0.6rem 0.8rem',
    fontSize: '0.9rem',
    fontFamily: 'var(--font-body)',
    outline: 'none',
    width: '100%',
  };

  const btnStyle = (variant: 'primary' | 'danger' | 'ghost' = 'ghost') => ({
    fontFamily: 'var(--font-display)',
    fontSize: '0.68rem',
    letterSpacing: '0.2em',
    textTransform: 'uppercase' as const,
    padding: '0.5rem 1rem',
    border: '1px solid',
    cursor: 'pointer',
    background: variant === 'primary' ? 'var(--white)' : 'transparent',
    color: variant === 'primary' ? 'var(--black)' : variant === 'danger' ? '#d4826a' : 'var(--white-dim)',
    borderColor: variant === 'primary' ? 'var(--white)' : variant === 'danger' ? '#d4826a' : 'var(--glass-border)',
  });

  return (
    <div>
      <h1 style={{ fontWeight: 200, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '2rem', fontSize: '1.5rem' }}>
        Collections
      </h1>

      <div style={{ marginBottom: '2rem', display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', maxWidth: '600px' }}>
        <input style={inputStyle} placeholder="ID (e.g. weddings)" value={newId} onChange={(e) => setNewId(e.target.value.toLowerCase().replace(/\s+/g, '-'))} />
        <input style={inputStyle} placeholder="Label (e.g. Weddings)" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} />
        <button style={btnStyle('primary')} onClick={addCollection} disabled={saving}>
          {saving ? '…' : 'Add'}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '600px' }}>
        {collections.map((col) => (
          <div key={col.id} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '1rem', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)' }}>
            <span style={{ fontSize: '0.7rem', letterSpacing: '0.15em', color: 'var(--gold)', textTransform: 'uppercase', minWidth: '80px' }}>{col.id}</span>
            <input
              style={inputStyle}
              defaultValue={col.label}
              onBlur={(e) => { if (e.target.value !== col.label) updateLabel(col.id, e.target.value); }}
            />
            <button style={btnStyle('danger')} onClick={() => deleteCollection(col.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add app/api/admin/collections/ app/admin/collections/
git commit -m "feat: admin collections CRUD"
```

---

## Task 13: Admin photo management (upload, assign, slideshow)

**Files:**
- Create: `app/api/admin/photos/route.ts`, `app/api/admin/photos/[id]/route.ts`, `app/admin/photos/page.tsx`

- [ ] **Step 1: Write `app/api/admin/photos/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getAllPhotosWithCollections, createPhoto } from '@/lib/db';
import { uploadPhoto } from '@/lib/r2';
import { randomUUID } from 'crypto';

export const runtime = 'edge';

export async function GET() {
  const photos = await getAllPhotosWithCollections();
  return NextResponse.json(photos);
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file         = formData.get('file') as File | null;
  const collectionId = formData.get('collection_id') as string | null;
  const altText      = formData.get('alt_text') as string | null;

  if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

  const ext   = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const id    = randomUUID();
  const r2Key = `${collectionId ?? 'unassigned'}/${id}.${ext}`;

  const buffer = await file.arrayBuffer();
  await uploadPhoto(r2Key, buffer, file.type || 'image/jpeg');
  await createPhoto(id, r2Key, collectionId || null, altText || null, 0);

  return NextResponse.json({ id, r2_key: r2Key }, { status: 201 });
}
```

- [ ] **Step 2: Write `app/api/admin/photos/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { updatePhoto, deletePhoto } from '@/lib/db';
import { deletePhotoFromR2 } from '@/lib/r2';

export const runtime = 'edge';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const allowed = ['collection_id', 'in_slideshow', 'alt_text', 'sort_order'] as const;
  const fields = Object.fromEntries(
    Object.entries(body).filter(([k]) => allowed.includes(k as typeof allowed[number]))
  ) as Parameters<typeof updatePhoto>[1];
  await updatePhoto(id, fields);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r2Key = await deletePhoto(id);
  if (r2Key) await deletePhotoFromR2(r2Key);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Write `app/admin/photos/page.tsx`**

This is the most complex admin page. It has three panels: upload, photo grid with assignment, slideshow toggle.

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import type { Collection, PhotoWithCollection } from '@/lib/types';

export default function PhotosPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [photos, setPhotos]           = useState<PhotoWithCollection[]>([]);
  const [uploading, setUploading]     = useState(false);
  const [selectedCollection, setSelectedCollection] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadAll() {
    const [cRes, pRes] = await Promise.all([
      fetch('/api/admin/collections'),
      fetch('/api/admin/photos'),
    ]);
    setCollections(await cRes.json());
    setPhotos(await pRes.json());
  }

  useEffect(() => { loadAll(); }, []);

  async function uploadFiles() {
    if (!fileRef.current?.files?.length) return;
    setUploading(true);
    for (const file of Array.from(fileRef.current.files)) {
      const fd = new FormData();
      fd.append('file', file);
      if (selectedCollection) fd.append('collection_id', selectedCollection);
      await fetch('/api/admin/photos', { method: 'POST', body: fd });
    }
    if (fileRef.current) fileRef.current.value = '';
    await loadAll();
    setUploading(false);
  }

  async function assignCollection(photoId: string, collectionId: string) {
    await fetch(`/api/admin/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collection_id: collectionId || null }),
    });
    await loadAll();
  }

  async function toggleSlideshow(photoId: string, current: 0 | 1) {
    await fetch(`/api/admin/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ in_slideshow: current === 1 ? 0 : 1 }),
    });
    await loadAll();
  }

  async function deletePhoto(photoId: string) {
    if (!confirm('Delete this photo? This cannot be undone.')) return;
    await fetch(`/api/admin/photos/${photoId}`, { method: 'DELETE' });
    await loadAll();
  }

  const selectStyle = {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--glass-border)',
    color: 'var(--white)',
    padding: '0.4rem 0.6rem',
    fontSize: '0.78rem',
    fontFamily: 'var(--font-display)',
    cursor: 'pointer',
  };

  return (
    <div>
      <h1 style={{ fontWeight: 200, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '2rem', fontSize: '1.5rem' }}>
        Photos
      </h1>

      {/* Upload */}
      <section style={{ marginBottom: '3rem', padding: '1.5rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', maxWidth: '600px' }}>
        <p style={{ fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '1rem' }}>Upload Photos</p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input ref={fileRef} type="file" accept="image/*" multiple style={{ color: 'var(--white-dim)', fontSize: '0.85rem' }} />
          <select style={selectStyle} value={selectedCollection} onChange={(e) => setSelectedCollection(e.target.value)}>
            <option value="">No collection</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button
            onClick={uploadFiles}
            disabled={uploading}
            style={{ fontFamily: 'var(--font-display)', fontSize: '0.68rem', letterSpacing: '0.2em', textTransform: 'uppercase', padding: '0.6rem 1.2rem', background: 'var(--white)', color: 'var(--black)', border: 'none', cursor: 'pointer' }}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </section>

      {/* Photo grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
        {photos.map((photo) => (
          <div key={photo.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', overflow: 'hidden' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/photo/${photo.r2_key}`} alt="" style={{ width: '100%', height: '160px', objectFit: 'cover', display: 'block' }} />
            <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <select
                style={{ ...selectStyle, width: '100%' }}
                value={photo.collection_id ?? ''}
                onChange={(e) => assignCollection(photo.id, e.target.value)}
              >
                <option value="">Unassigned</option>
                {collections.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '0.68rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--white-dim)', cursor: 'pointer', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={photo.in_slideshow === 1}
                    onChange={() => toggleSlideshow(photo.id, photo.in_slideshow)}
                  />
                  Slideshow
                </label>
                <button
                  onClick={() => deletePhoto(photo.id)}
                  style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#d4826a', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add app/api/admin/photos/ app/admin/photos/
git commit -m "feat: admin photo management — upload, assign, slideshow, delete"
```

---

## Task 14: Profile photo in R2 and CSS inner-page selector fix

**Files:**
- Modify: `styles/globals.css`

- [ ] **Step 1: Fix `body.inner-page` selectors in `globals.css`**

In `globals.css`, replace all instances of `body.inner-page .content` with `.content.inner-page`, and all `body.inner-page` selectors with `.inner-page` (since in Next.js we apply the class to `.content` directly, not `<body>`).

Search for: `body.inner-page`
Replace with: `.inner-page`

This affects approximately 8 rules. Verify the resulting CSS still targets the right elements.

- [ ] **Step 2: Upload profile photo to R2 for local dev**

```bash
# Place the profile photo into the R2 local store for wrangler dev
wrangler r2 object put james-plant-photography-photos/profile-photo.jpg \
  --file=public/img/profile-photo.jpg \
  --local
```

For production, upload via the Cloudflare dashboard or:
```bash
wrangler r2 object put james-plant-photography-photos/profile-photo.jpg \
  --file=public/img/profile-photo.jpg
```

- [ ] **Step 3: Commit**

```bash
git add styles/globals.css
git commit -m "fix: inner-page CSS selector for Next.js (body class → content class)"
```

---

## Task 15: Smoke test and local verification

- [ ] **Step 1: Start local dev server**

```bash
npm run dev
```

Visit `http://localhost:3000`. Expected:
- Home page loads with specialties list and CTA links
- Background slideshow (will be empty until photos added to local D1)
- Nav overlay opens/closes, active link highlighted
- All 5 nav items work

- [ ] **Step 2: Verify gallery page**

Visit `http://localhost:3000/gallery`. Expected:
- Dark background (no slideshow)
- Collection tabs render
- Grid empty (no photos in local D1 yet)

- [ ] **Step 3: Verify admin**

Visit `http://localhost:3000/admin`. Expected (dev mode, no auth):
- Admin layout with sidebar
- Dashboard shows 0/0/0/0 stats
- Collections page loads, shows 5 seeded collections
- Photos page loads with upload form

- [ ] **Step 4: Upload a test photo via admin**

1. Go to `http://localhost:3000/admin/photos`
2. Select a jpg from `public/img/photos/unsorted/`
3. Assign it to "Portraits"
4. Click Upload
5. Verify it appears in the grid with correct thumbnail
6. Go to gallery — verify it appears under Portraits tab

- [ ] **Step 5: Verify booking form**

Visit `http://localhost:3000/booking`. Submit form with missing fields — verify validation errors appear inline.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: complete Next.js + Cloudflare D1/R2 portfolio rebuild"
```

---

## Task 16: Cloudflare deployment setup (manual steps)

These steps require the Cloudflare dashboard and cannot be automated.

- [ ] **Step 1: Create D1 database**

```bash
wrangler d1 create james-plant-photography
# Copy the database_id from output into wrangler.toml
```

- [ ] **Step 2: Create R2 bucket**

```bash
wrangler r2 bucket create james-plant-photography-photos
```

- [ ] **Step 3: Apply schema to production D1**

```bash
npm run db:migrate
npm run db:seed
```

- [ ] **Step 4: Connect Cloudflare Pages**

In the Cloudflare dashboard:
- Pages → Create project → Connect to Git → select this repo
- Branch: `2026-rebuild-nextjs`
- Build command: `npm run cf:build`
- Output directory: `.vercel/output/static`
- Add environment variables: `SMTP2GO_API_KEY`, `NODE_ENV=production`

- [ ] **Step 5: Set up Cloudflare Access for admin**

In Zero Trust dashboard:
- Access → Applications → Add application → Self-hosted
- Application domain: `yourdomain.com/admin`
- Policy: Allow → Emails → `jamesplant@gmail.com`
- This gives you a Google SSO login protecting all `/admin` routes — no code required

- [ ] **Step 6: Upload existing photos via admin UI**

Log into the admin at `https://yourdomain.com/admin/photos` and use the upload form to add your existing photos from `public/img/photos/` into R2, assigning them to the correct collections.
