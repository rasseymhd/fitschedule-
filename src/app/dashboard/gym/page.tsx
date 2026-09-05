import { redirect } from 'next/navigation';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import GymDashboardForm from '@/components/GymDashboardForm';

export default async function GymDashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.role !== 'gym') redirect('/');
  if (profile.status !== 'active') redirect('/pending');

  const supabase = await createClient();
  const { data: gym } = await supabase.from('gyms').select('*').eq('owner_id', profile.id).single();
  if (!gym) redirect('/pending');

  return (
    <div className="wrap" style={{ paddingTop: 36, paddingBottom: 60 }}>
      <div className="block-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 24, marginBottom: 26 }}>
        <div>
          <h2>My Gym</h2>
          <p>Manage the details customers see for your gym.</p>
        </div>
      </div>
      <div className="card" style={{ padding: 28, maxWidth: 760 }}>
        <GymDashboardForm gym={gym} />
      </div>
    </div>
  );
}
