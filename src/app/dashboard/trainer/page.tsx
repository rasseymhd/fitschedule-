import { redirect } from 'next/navigation';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import TrainerDashboardTabs from '@/components/TrainerDashboardTabs';

export default async function TrainerDashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.role !== 'trainer') redirect('/');
  if (profile.status !== 'active') redirect('/pending');

  const supabase = await createClient();
  const { data: trainer } = await supabase.from('trainers').select('*').eq('owner_id', profile.id).single();
  if (!trainer) redirect('/pending');

  const [{ data: gyms }, { data: bookings }] = await Promise.all([
    supabase.from('gyms').select('id, name').eq('status', 'active').order('name'),
    supabase.from('bookings').select('day, start_time, booking_date, client_name').eq('trainer_id', trainer.id)
  ]);

  return (
    <div className="wrap" style={{ paddingTop: 36, paddingBottom: 60 }}>
      <div className="block-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 24 }}>
        <div>
          <h2>Trainer Dashboard</h2>
          <p>Manage your profile, plans, and schedule.</p>
        </div>
      </div>
      <TrainerDashboardTabs trainer={trainer} gyms={gyms ?? []} bookings={bookings ?? []} />
    </div>
  );
}
