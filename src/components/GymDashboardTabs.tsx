'use client';

import { useState } from 'react';
import GymDashboardForm from '@/components/GymDashboardForm';
import type { Gym, Trainer } from '@/lib/types';

type Pane = 'dashboard' | 'specialties' | 'trainers' | 'edit';

interface Stats {
  trainerCount: number;
  specialtyCount: number;
  customerCount: number;
  bookingCount: number;
}

export default function GymDashboardTabs({
  gym,
  trainers,
  specialties,
  stats
}: {
  gym: Gym;
  trainers: Trainer[];
  specialties: string[];
  stats: Stats;
}) {
  const [pane, setPane] = useState<Pane>('dashboard');

  return (
    <div className="dash-shell">
      <div className="dash-nav">
        <button className={pane === 'dashboard' ? 'active' : ''} onClick={() => setPane('dashboard')}>Dashboard</button>
        <button className={pane === 'specialties' ? 'active' : ''} onClick={() => setPane('specialties')}>Specialties</button>
        <button className={pane === 'trainers' ? 'active' : ''} onClick={() => setPane('trainers')}>Trainers</button>
        <button className={pane === 'edit' ? 'active' : ''} onClick={() => setPane('edit')}>Edit Details</button>
      </div>
      <div className="dash-content">
        {pane === 'dashboard' && (
          <div>
            <div className="stat-strip">
              <div className="card stat-box"><div className="n">{stats.trainerCount}</div><div className="l">Trainers</div></div>
              <div className="card stat-box"><div className="n">{stats.specialtyCount}</div><div className="l">Specialties offered</div></div>
              <div className="card stat-box"><div className="n">{stats.customerCount}</div><div className="l">Unique customers</div></div>
              <div className="card stat-box"><div className="n">{stats.bookingCount}</div><div className="l">Total bookings</div></div>
            </div>

            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                {gym.photo_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={gym.photo_url}
                    alt={gym.name}
                    style={{ width: 160, height: 120, objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 220 }}>
                  <h3 style={{ fontSize: 20, marginBottom: 6 }}>{gym.name}</h3>
                  <div style={{ color: 'var(--ink-faint)', fontSize: 13, marginBottom: 4 }}>{gym.location}</div>
                  {gym.founded && (
                    <div style={{ color: 'var(--ink-faint)', fontSize: 13, marginBottom: 10 }}>Founded {gym.founded}</div>
                  )}
                  {gym.tags.length > 0 && (
                    <div className="tags" style={{ marginBottom: 10 }}>
                      {gym.tags.map((t) => (
                        <span key={t} className="tag">{t}</span>
                      ))}
                    </div>
                  )}
                  <p style={{ fontSize: 14, color: 'var(--ink-dim)', margin: 0, lineHeight: 1.6 }}>
                    {gym.description || 'No description yet — add one from the Edit Details tab.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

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
