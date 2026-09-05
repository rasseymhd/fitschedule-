'use client';

import { useMemo, useState } from 'react';
import TrainerCard from '@/components/TrainerCard';
import type { Trainer } from '@/lib/types';

type TrainerWithGym = Trainer & { gym?: { id: string; name: string } | null };

export default function TrainersFilterGrid({
  trainers,
  initialGymId
}: {
  trainers: TrainerWithGym[];
  initialGymId?: string;
}) {
  const [specialty, setSpecialty] = useState('All');
  const [gymFilter, setGymFilter] = useState(initialGymId || '');

  const specialties = useMemo(() => {
    const set = new Set<string>();
    trainers.forEach((t) => t.specialties.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set).sort()];
  }, [trainers]);

  const filtered = trainers.filter((t) => {
    if (specialty !== 'All' && !t.specialties.includes(specialty)) return false;
    if (gymFilter && t.gym_id !== gymFilter) return false;
    return true;
  });

  return (
    <>
      <div className="filter-row" style={{ marginBottom: 26, flexWrap: 'wrap' }}>
        {specialties.map((s) => (
          <button
            key={s}
            className={`chip${specialty === s ? ' active' : ''}`}
            onClick={() => setSpecialty(s)}
          >
            {s}
          </button>
        ))}
        {gymFilter && (
          <button className="chip active" onClick={() => setGymFilter('')}>
            Clear gym filter ✕
          </button>
        )}
      </div>
      <div className="trainer-grid">
        {filtered.map((t) => (
          <TrainerCard key={t.id} trainer={t} gymName={t.gym?.name} />
        ))}
        {filtered.length === 0 && (
          <div className="empty-note-lg" style={{ gridColumn: '1/-1' }}>
            No trainers match this filter yet.
          </div>
        )}
      </div>
    </>
  );
}
