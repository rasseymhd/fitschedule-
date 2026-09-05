import { createClient } from '@/lib/supabase/server';
import TrainersFilterGrid from '@/components/TrainersFilterGrid';

export default async function TrainersPage({
  searchParams
}: {
  searchParams: Promise<{ gym?: string }>;
}) {
  const { gym } = await searchParams;
  const supabase = await createClient();
  const { data: trainers } = await supabase
    .from('trainers')
    .select('*, gym:gyms(id, name)')
    .eq('status', 'active')
    .order('name');

  return (
    <section className="block" style={{ borderBottom: 'none', paddingTop: 44 }}>
      <div className="wrap">
        <div className="block-head">
          <div>
            <h2>All Trainers</h2>
            <p>Filter by specialty, then tap a card to see their full profile and book.</p>
          </div>
        </div>
        <TrainersFilterGrid trainers={(trainers ?? []) as any} initialGymId={gym} />
      </div>
    </section>
  );
}
