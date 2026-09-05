import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BookingForm from '@/components/BookingForm';

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export default async function TrainerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: trainer } = await supabase
    .from('trainers')
    .select('*, gym:gyms(name, location)')
    .eq('id', id)
    .eq('status', 'active')
    .single();

  if (!trainer) notFound();

  const { data: bookedSlots } = await supabase
    .from('trainer_booked_slots')
    .select('day, start_time')
    .eq('trainer_id', id);

  const bookedKeys = new Set((bookedSlots ?? []).map((b: any) => `${b.day}|${b.start_time}`));

  return (
    <div className="wrap" style={{ paddingTop: 44, paddingBottom: 60 }}>
      <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
        <div className="modal-head">
          <div className="avatar" style={{ background: '#A8FF3E' }}>
            {trainer.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={trainer.photo_url} alt={trainer.name} />
            ) : (
              initials(trainer.name)
            )}
          </div>
          <div className="titles">
            <h3>{trainer.name}</h3>
            <div className="sub">
              {(trainer as any).gym ? `${(trainer as any).gym.name} · ${(trainer as any).gym.location}` : 'Unassigned'}
            </div>
          </div>
        </div>
        <div className="modal-body">
          <div className="specialty-list">
            {trainer.specialties.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>

          <div className="diet-block">
            <h5>Schedule &amp; booking</h5>
          </div>
          <BookingForm
            trainerId={trainer.id}
            gymId={trainer.gym_id}
            schedule={trainer.schedule}
            bookedKeys={bookedKeys}
          />

          <div className="diet-block" style={{ marginTop: 30 }}>
            <h5>Workout plan</h5>
            <p>{trainer.workout_plan?.trim() || "This trainer hasn't published a workout plan yet."}</p>
          </div>
          <div className="diet-block">
            <h5>Coaching philosophy</h5>
            <p>{trainer.diet?.trim() || '—'}</p>
          </div>
          <div className="diet-block">
            <h5>Meal plan</h5>
            <p>{trainer.meal_plan?.trim() || "This trainer hasn't published a meal plan yet."}</p>
          </div>
          <div className="diet-block">
            <h5>Bio</h5>
            <p>{trainer.bio}</p>
          </div>
          <div className="diet-block">
            <h5>Rate</h5>
            <p>MVR {trainer.rate} per session</p>
          </div>
        </div>
      </div>
    </div>
  );
}
