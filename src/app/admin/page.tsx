import { redirect } from 'next/navigation';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import AdminConsole from '@/components/AdminConsole';

async function signedDocUrl(supabase: Awaited<ReturnType<typeof createClient>>, path: string | null) {
  if (!path) return null;
  const { data } = await supabase.storage.from('verification-docs').createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.role !== 'admin') redirect('/');

  const supabase = await createClient();

  const todayIso = new Date().toISOString().slice(0, 10);
  const weekAheadIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [
    { count: gymCount },
    { count: trainerCount },
    { count: bookingCount },
    { count: upcomingCount },
    { data: recentBookings },
    { data: pendingTrainers },
    { data: pendingGyms },
    { data: allGyms },
    { data: allTrainers },
    { data: allBookings },
    { data: allUsers }
  ] = await Promise.all([
    supabase.from('gyms').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('trainers').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .gte('booking_date', todayIso)
      .lte('booking_date', weekAheadIso),
    supabase
      .from('bookings')
      .select('client_name, day, start_time, end_time, trainer:trainers(name), gym:gyms(name)')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('trainers')
      .select('*, owner:profiles!trainers_owner_id_fkey(id, name, email, created_at)')
      .eq('status', 'pending'),
    supabase
      .from('gyms')
      .select('*, owner:profiles!gyms_owner_id_fkey(id, name, email, created_at)')
      .eq('status', 'pending'),
    supabase.from('gyms').select('*, trainers(count)').order('name'),
    supabase.from('trainers').select('*, gym:gyms(name)').order('name'),
    supabase
      .from('bookings')
      .select('*, trainer:trainers(name), gym:gyms(name)')
      .order('booking_date', { ascending: false }),
    supabase.from('profiles').select('*').order('created_at', { ascending: false })
  ]);

  const trainerCards = await Promise.all(
    (pendingTrainers ?? []).map(async (t: any) => ({
      ...t,
      certSignedUrl: await signedDocUrl(supabase, t.cert_url)
    }))
  );
  const gymCards = await Promise.all(
    (pendingGyms ?? []).map(async (g: any) => ({
      ...g,
      businessCertSignedUrl: await signedDocUrl(supabase, g.business_cert_url),
      ownerIdSignedUrl: await signedDocUrl(supabase, g.owner_id_card_url)
    }))
  );

  return (
    <div>
      <div className="wrap" style={{ paddingTop: 36 }}>
        <div className="block-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 24, marginBottom: 0 }}>
          <div>
            <h2>Admin Console</h2>
            <p>Manage gyms, trainers, and incoming bookings.</p>
          </div>
        </div>
      </div>

      <AdminConsole
        stats={{
          gymCount: gymCount ?? 0,
          trainerCount: trainerCount ?? 0,
          bookingCount: bookingCount ?? 0,
          upcomingCount: upcomingCount ?? 0
        }}
        recentBookings={recentBookings ?? []}
        trainerCards={trainerCards}
        gymCards={gymCards}
        gyms={allGyms ?? []}
        trainers={allTrainers ?? []}
        bookings={allBookings ?? []}
        users={allUsers ?? []}
        currentUserId={profile.id}
      />
    </div>
  );
}
