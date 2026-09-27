'use client';

import { useState, useTransition } from 'react';
import { saveTrainerProfile, saveTrainerPlans } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import TrainerCalendar from '@/components/TrainerCalendar';
import type { Trainer, ScheduleSlot } from '@/lib/types';

type Pane = 'profile' | 'plans' | 'calendar';

export default function TrainerDashboardTabs({
  trainer,
  gyms,
  bookings
}: {
  trainer: Trainer;
  gyms: { id: string; name: string }[];
  bookings: { day: string; start_time: string; booking_date: string; client_name: string }[];
}) {
  const [pane, setPane] = useState<Pane>('calendar');
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const scheduleText = trainer.schedule
    .map((s: ScheduleSlot) => `${s.day}, ${s.start}, ${s.end}${s.specialty ? `, ${s.specialty}` : ''}`)
    .join('\n');

  function submitProfile(formData: FormData) {
    startTransition(async () => {
      const res = await saveTrainerProfile(formData);
      toast(res.error ? res.error : 'Profile updated');
    });
  }

  function submitPlans(formData: FormData) {
    startTransition(async () => {
      const res = await saveTrainerPlans(formData);
      toast(res.error ? res.error : 'Plans updated');
    });
  }

  return (
    <div className="dash-shell">
      <div className="dash-nav">
        <button className={pane === 'profile' ? 'active' : ''} onClick={() => setPane('profile')}>My Profile</button>
        <button className={pane === 'plans' ? 'active' : ''} onClick={() => setPane('plans')}>Workout &amp; Meal Plans</button>
        <button className={pane === 'calendar' ? 'active' : ''} onClick={() => setPane('calendar')}>Calendar</button>
      </div>
      <div className="dash-content">
        {pane === 'profile' && (
          <form action={submitProfile}>
            <div className="form-grid">
              <div className="form-row"><label>Full name</label><input name="name" defaultValue={trainer.name} /></div>
              <div className="form-row">
                <label>Assigned gym</label>
                <select name="gym_id" defaultValue={trainer.gym_id ?? ''}>
                  <option value="">Unassigned</option>
                  {gyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div className="form-row"><label>Specialties (comma separated)</label><input name="specialties" defaultValue={trainer.specialties.join(', ')} /></div>
              <div className="form-row"><label>Rate per session (MVR)</label><input name="rate" defaultValue={trainer.rate} /></div>
              <div className="form-row full"><label>Photo URL</label><input name="photo_url" defaultValue={trainer.photo_url ?? ''} placeholder="https://..." /></div>
              <div className="form-row full"><label>Bio</label><textarea name="bio" rows={2} defaultValue={trainer.bio} /></div>
              <div className="form-row full"><label>Diet plan philosophy (shown on your public profile)</label><textarea name="diet" rows={2} defaultValue={trainer.diet} /></div>
              <div className="form-row full">
                <label>Weekly schedule (day, start, end, specialty — one per line; specialty optional)</label>
                <textarea name="schedule" rows={4} defaultValue={scheduleText} placeholder={'Monday, 06:00, 07:00, Strength\nWednesday, 06:00, 07:00, Strength'} />
              </div>
            </div>
            <button className="btn btn-neon btn-sm" style={{ marginTop: 6 }} disabled={isPending}>Save profile</button>
          </form>
        )}

        {pane === 'plans' && (
          <form action={submitPlans}>
            <div className="form-row full">
              <label>Workout plan (visible to clients on your profile)</label>
              <textarea name="workout_plan" rows={6} defaultValue={trainer.workout_plan} />
            </div>
            <div className="form-row full">
              <label>Meal plan (visible to clients on your profile)</label>
              <textarea name="meal_plan" rows={6} defaultValue={trainer.meal_plan} />
            </div>
            <button className="btn btn-neon btn-sm" disabled={isPending}>Save plans</button>
          </form>
        )}

        {pane === 'calendar' && <TrainerCalendar schedule={trainer.schedule} bookings={bookings} />}
      </div>
    </div>
  );
}
