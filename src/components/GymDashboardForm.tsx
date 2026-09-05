'use client';

import { useState, useTransition } from 'react';
import { saveGymDetails } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import LocationPicker from '@/components/LocationPicker';
import type { Gym } from '@/lib/types';

export default function GymDashboardForm({ gym }: { gym: Gym }) {
  const [lat, setLat] = useState(gym.lat);
  const [lng, setLng] = useState(gym.lng);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function submit(formData: FormData) {
    formData.set('lat', String(lat));
    formData.set('lng', String(lng));
    startTransition(async () => {
      const res = await saveGymDetails(formData);
      toast(res.error ? res.error : 'Gym details updated');
    });
  }

  return (
    <form action={submit}>
      <div className="form-grid">
        <div className="form-row"><label>Gym name</label><input name="name" defaultValue={gym.name} /></div>
        <div className="form-row"><label>Location</label><input name="location" defaultValue={gym.location} /></div>
        <div className="form-row"><label>Founded year</label><input name="founded" defaultValue={gym.founded ?? ''} /></div>
        <div className="form-row"><label>Photo URL</label><input name="photo_url" defaultValue={gym.photo_url ?? ''} placeholder="https://..." /></div>
        <div className="form-row full"><label>Facility tags (comma separated)</label><input name="tags" defaultValue={gym.tags.join(', ')} /></div>
        <LocationPicker lat={lat} lng={lng} onChange={(newLat, newLng) => { setLat(newLat); setLng(newLng); }} />
        <div className="form-row full"><label>Description</label><textarea name="description" rows={3} defaultValue={gym.description} /></div>
      </div>
      <button className="btn btn-neon btn-sm" style={{ marginTop: 6 }} disabled={isPending}>Save gym details</button>
    </form>
  );
}
