'use client';

import { useState } from 'react';
import GymDashboardForm from '@/components/GymDashboardForm';
import type { Gym, Trainer } from '@/lib/types';

type Pane = 'specialties' | 'trainers' | 'edit';

export default function GymDashboardTabs({ gym, trainers, specialties }: { gym: Gym; trainers: Trainer[]; specialties: string[] }) {
  const [pane, setPane] = useState<Pane>('specialties');

  return (
    <div className="dash-shell">
      <div className="dash-nav">
        <button className={pane === 'specialties' ? 'active' : ''} onClick={() => setPane('specialties')}>Specialties</button>
        <button className={pane === 'trainers' ? 'active' : ''} onClick={() => setPane('trainers')}>Trainers</button>
        <button className={pane === 'edit' ? 'active' : ''} onClick={() => setPane('edit')}>Edit Details</button>
      </div>
      <div className="dash-content">
        {pane === 'specialties' && (
          <div>
            <h4 style={{ fontSize: 16, marginBottom: 14 }}>Gym specialties</h4>
            {specialties.length === 0 ? (
              <div className="empty-note">No specialties yet — they’re pulled from your trainers’ profiles.</div>
            ) : (
              <div className="tags">
                {specialties.map((s) => (
                  <span key={s} className="tag">{s}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {pane === 'trainers' && (
          <div>
            <h4 style={{ fontSize: 16, marginBottom: 14 }}>Trainers at this gym</h4>
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Specialties</th><th>Rate</th><th>Status</th></tr></thead>
              <tbody>
                {trainers.map((t) => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{t.specialties.join(', ') || '—'}</td>
                    <td>MVR {t.rate}</td>
                    <td style={{ textTransform: 'capitalize' }}>{t.status}</td>
                  </tr>
                ))}
                {trainers.length === 0 && (
                  <tr><td colSpan={4} className="empty-note">No trainers assigned to this gym yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {pane === 'edit' && (
          <div>
            <h4 style={{ fontSize: 16, marginBottom: 14 }}>Edit gym details</h4>
            <GymDashboardForm gym={gym} />
          </div>
        )}
      </div>
    </div>
  );
}
