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
