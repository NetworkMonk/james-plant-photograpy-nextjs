'use client';

import { useEffect, useRef, useState } from 'react';

export default function BackgroundSlideshow() {
  const [keys, setKeys] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetch('/api/slideshow')
      .then((r) => r.json())
      .then((data) => {
        const { keys: rawKeys } = data as { keys: string[] };
        // Shuffle
        const shuffled = [...rawKeys].sort(() => Math.random() - 0.5);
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
