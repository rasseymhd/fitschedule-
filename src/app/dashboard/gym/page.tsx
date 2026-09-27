import { redirect } from 'next/navigation';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import GymDashboardTabs from '@/components/GymDashboardTabs';
import type { Trainer } from '@/lib/types';

export default async function GymDashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.role !== 'gym') redirect('/');
  if (profile.status !== 'active') redirect('/pending');

  const supabase = await createClient();
  const { data: gym } = await supabase.from('gyms').select('*').eq('owner_id', profile.id).single();
  if (!gym) redirect('/pending');

  const [{ data: trainers }, { count: bookingCount }, { data: bookingCustomers }] = await Promise.all([
    supabase.from('trainers').select('*').eq('gym_id', gym.id).order('name'),
    supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('gym_id', gym.id),
    supabase.from('bookings').select('customer_id').eq('gym_id', gym.id)
  ]);

  const trainerList = (trainers ?? []) as Trainer[];
  const specialties = Array.from(new Set(trainerList.flatMap((t) => t.specialties))).sort();
  const customerCount = new Set((bookingCustomers ?? []).map((b: any) => b.customer_id).filter(Boolean)).size;

  return (
    <div className="wrap" style={{ paddingTop: 36, paddingBottom: 60 }}>
      <div className="block-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 24, marginBottom: 26 }}>
        <div>
          <h2>My Gym</h2>
          <p>Manage the details customers see for your gym.</p>
        </div>
      </div>

      <div className="stat-strip">
        <div className="card stat-box"><div className="n">{trainerList.length}</div><div className="l">Trainers</div></div>
        <div className="card stat-box"><div className="n">{specialties.length}</div><div className="l">Specialties offered</div></div>
        <div className="card stat-box"><div className="n">{customerCount}</div><div className="l">Unique customers</div></div>
        <div className="card stat-box"><div className="n">{bookingCount ?? 0}</div><div className="l">Total bookings</div></div>
      </div>

      <GymDashboardTabs gym={gym} trainers={trainerList} specialties={specialties} />
    </div>
  );
}
