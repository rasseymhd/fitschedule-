import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import GymsMap from '@/components/GymsMap';
import type { Gym } from '@/lib/types';

export default async function GymsPage() {
  const supabase = await createClient();
  const { data: gyms } = await supabase
    .from('gyms')
    .select('*, trainers(count)')
    .eq('status', 'active')
    .order('name');

  const list = (gyms ?? []) as unknown as (Gym & { trainers: { count: number }[] })[];

  return (
    <section className="block" style={{ borderBottom: 'none', paddingTop: 44 }}>
      <div className="wrap">
        <div className="block-head">
          <div>
            <h2>Partner Gyms</h2>
            <p>Pick a location to see who trains there.</p>
          </div>
        </div>

        <GymsMap gyms={list} />

        <div className="gym-grid" style={{ marginTop: 26 }}>
          {list.map((g) => (
            <Link key={g.id} href={`/trainers?gym=${g.id}`} className="card gym-card">
              {g.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="photo" src={g.photo_url} alt={g.name} />
              )}
              <div className="gym-inner">
                <div className="loc">{g.location}</div>
                <h3>{g.name}</h3>
                <div className="meta">
                  <div><b>{g.trainers?.[0]?.count ?? 0}</b>Trainers</div>
                  <div><b>{g.founded ?? '—'}</b>Founded</div>
                </div>
                <div className="tags">
                  {g.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
          {list.length === 0 && <div className="empty-note-lg">No gyms yet.</div>}
        </div>
      </div>
    </section>
  );
}
