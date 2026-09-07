'use client';

import { useMemo, useState, useTransition } from 'react';
import { createBooking } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import type { ScheduleSlot } from '@/lib/types';

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface Props {
  trainerId: string;
  gymId: string | null;
  schedule: ScheduleSlot[];
  bookedKeys: Set<string>; // `${day}|${start}`
}

export default function BookingForm({ trainerId, gymId, schedule, bookedKeys }: Props) {
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [picked, setPicked] = useState<ScheduleSlot | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const specialties = useMemo(() => {
    const set = new Set<string>();
    schedule.forEach((s) => s.specialty && set.add(s.specialty));
    return Array.from(set).sort();
  }, [schedule]);

  const sorted = useMemo(
    () => [...schedule].sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)),
    [schedule]
  );

  const filtered = specialtyFilter === 'All' ? sorted : sorted.filter((s) => s.specialty === specialtyFilter);

  function handleSubmit(formData: FormData) {
    if (!picked) {
      toast('Pick a time slot first');
      return;
    }
    formData.set('trainer_id', trainerId);
    formData.set('gym_id', gymId || '');
    formData.set('day', picked.day);
    formData.set('start', picked.start);
    formData.set('end', picked.end);

    startTransition(async () => {
      const res = await createBooking(formData);
      if (res?.error) {
        toast(res.error);
      } else {
        toast(`Booked — ${picked.day} ${picked.start}`);
        setPicked(null);
      }
    });
  }

  return (
    <>
      <p style={{ fontSize: 13, color: 'var(--ink-faint)', margin: '0 0 14px' }}>
        Tap an open slot to start your booking.
      </p>

      {specialties.length > 1 && (
        <div className="filter-row" style={{ marginBottom: 18 }}>
          {['All', ...specialties].map((s) => (
            <button
              key={s}
              className={`chip${specialtyFilter === s ? ' active' : ''}`}
              onClick={() => setSpecialtyFilter(s)}
              type="button"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <table className="sched-table">
        <thead>
          <tr>
            <th>Day</th>
            <th>Time</th>
            {specialties.length > 0 && <th>Specialty</th>}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((s, i) => {
            const booked = bookedKeys.has(`${s.day}|${s.start}`);
            return (
              <tr key={i} className={booked ? 'booked' : ''}>
                <td>{s.day}</td>
                <td>{s.start} – {s.end}</td>
                {specialties.length > 0 && <td>{s.specialty || '—'}</td>}
                <td>
                  <button
                    className="slot-btn"
                    disabled={booked}
                    onClick={() => setPicked(s)}
                  >
                    {booked ? 'Booked' : 'Select'}
                  </button>
                </td>
              </tr>
            );
          })}
          {filtered.length === 0 && (
            <tr><td colSpan={specialties.length > 0 ? 4 : 3} className="empty-note">No slots published yet.</td></tr>
          )}
        </tbody>
      </table>

      {picked && (
        <div style={{ marginTop: 26, borderTop: '1px solid var(--line)', paddingTop: 22 }}>
          <h4 style={{ fontSize: 16, marginBottom: 16 }}>Confirm your session</h4>
          <div className="slot-picked">
            <span>
              <b>{picked.day}</b>, {picked.start} – {picked.end}
              {picked.specialty ? ` · ${picked.specialty}` : ''}
            </span>
            <button className="icon-btn" onClick={() => setPicked(null)} title="Change slot">&times;</button>
          </div>
          <form action={handleSubmit}>
            <div className="form-grid">
              <div className="form-row"><label>Your name</label><input name="client_name" placeholder="Full name" required /></div>
              <div className="form-row"><label>Phone or email</label><input name="client_contact" placeholder="7xxxxxx or email" required /></div>
              <div className="form-row full">
                <label>Goal / note for trainer (optional)</label>
                <textarea name="note" rows={2} placeholder="e.g. recovering from knee injury, want to focus on fat loss" />
              </div>
            </div>
            <button className="btn btn-neon" style={{ width: '100%', marginTop: 6 }} disabled={isPending}>
              {isPending ? 'Booking…' : 'Book this slot'}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
