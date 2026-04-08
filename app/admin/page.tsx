import { getCollections, getAllPhotosWithCollections } from '@/lib/db';

export const dynamic = 'force-dynamic';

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
