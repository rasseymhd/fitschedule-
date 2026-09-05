import Link from 'next/link';
import type { Trainer } from '@/lib/types';

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function colorFor(seed: string) {
  const palette = ['#A8FF3E', '#6FE0C6', '#7FB2FF', '#FFD166', '#C792EA'];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h += seed.charCodeAt(i);
  return palette[h % palette.length];
}

export default function TrainerCard({ trainer, gymName }: { trainer: Trainer; gymName?: string }) {
  return (
    <Link href={`/trainers/${trainer.id}`} className="card trainer-card">
      <div className="trainer-photo" style={{ background: colorFor(trainer.name) }}>
        {trainer.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={trainer.photo_url} alt={trainer.name} />
        ) : (
          initials(trainer.name)
        )}
      </div>
      <div className="trainer-body">
        <div className="gymtag">{gymName || 'Unassigned'}</div>
        <h4>{trainer.name}</h4>
        <div className="specs">
          {trainer.specialties.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="price">
          From <b>MVR {trainer.rate}</b> / session
        </div>
      </div>
    </Link>
  );
}
