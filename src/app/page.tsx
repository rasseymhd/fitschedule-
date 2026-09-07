import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import TrainerCard from '@/components/TrainerCard';

export default async function HomePage() {
  const supabase = await createClient();

  const [{ count: gymCount }, { count: trainerCount }, { count: bookingCount }, { data: featured }] =
    await Promise.all([
      supabase.from('gyms').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('trainers').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('bookings').select('*', { count: 'exact', head: true }),
      supabase.from('trainers').select('*, gym:gyms(name)').eq('status', 'active').limit(3)
    ]);

  return (
    <div>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Malé · Hulhumalé · Villimalé</div>
            <h1>Every gym. Every coach. One booking.</h1>
            <p className="lede">
              FitSchedule puts every partner gym and personal trainer on one page. Compare specialties,
              check schedules, read the diet plans, and lock in a session without a single phone call.
            </p>
            <div className="hero-cta">
              <Link href="/trainers" className="btn btn-neon">Find a Trainer</Link>
              <Link href="/gyms" className="btn btn-outline">Browse Gyms</Link>
            </div>
          </div>
          <div className="card stat-panel">
            <div className="stat-row"><span className="lbl">Partner gyms</span><span className="num">{gymCount ?? 0}</span></div>
            <div className="stat-row"><span className="lbl">Certified trainers</span><span className="num">{trainerCount ?? 0}</span></div>
            <div className="stat-row"><span className="lbl">Sessions booked</span><span className="num">{bookingCount ?? 0}</span></div>
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="block-head">
            <div><h2>Featured Trainers</h2><p>A few of the coaches on FitSchedule.</p></div>
            <Link href="/trainers" className="btn btn-outline btn-sm">View all</Link>
          </div>
          <div className="trainer-grid">
            {(featured ?? []).map((t: any) => (
              <TrainerCard key={t.id} trainer={t} gymName={t.gym?.name} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
