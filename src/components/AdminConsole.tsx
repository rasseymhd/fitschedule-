'use client';

import { useState, useTransition } from 'react';
import {
  approveTrainer,
  approveGym,
  adminSaveGym,
  adminDeleteGym,
  adminSaveTrainer,
  adminDeleteTrainer,
  adminCancelBooking,
  adminUpdateUserRole
} from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import LocationPicker from '@/components/LocationPicker';
import VerifyActions from '@/components/VerifyActions';
import type { ScheduleSlot, UserRole } from '@/lib/types';

type Pane = 'overview' | 'verifications' | 'gyms' | 'trainers' | 'bookings' | 'users';

const ROLES: UserRole[] = ['customer', 'trainer', 'gym', 'admin'];

function isImagePath(path: string | null) {
  if (!path) return false;
  return /\.(png|jpe?g|gif|webp)$/i.test(path);
}

export default function AdminConsole({
  stats,
  recentBookings,
  trainerCards,
  gymCards,
  gyms,
  trainers,
  bookings,
  users,
  currentUserId
}: {
  stats: { gymCount: number; trainerCount: number; bookingCount: number; upcomingCount: number };
  recentBookings: any[];
  trainerCards: any[];
  gymCards: any[];
  gyms: any[];
  trainers: any[];
  bookings: any[];
  users: any[];
  currentUserId: string;
}) {
  const [pane, setPane] = useState<Pane>('overview');
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const [editingGym, setEditingGym] = useState<any | null>(null);
  const [gymFormOpen, setGymFormOpen] = useState(false);
  const [gymLat, setGymLat] = useState(4.1755);
  const [gymLng, setGymLng] = useState(73.5093);

  const [editingTrainer, setEditingTrainer] = useState<any | null>(null);
  const [trainerFormOpen, setTrainerFormOpen] = useState(false);

  const hasNoApplications = trainerCards.length === 0 && gymCards.length === 0;

  function openGymForm(gym: any | null) {
    setEditingGym(gym);
    setGymLat(gym?.lat ?? 4.1755);
    setGymLng(gym?.lng ?? 73.5093);
    setGymFormOpen(true);
  }

  function submitGym(formData: FormData) {
    formData.set('lat', String(gymLat));
    formData.set('lng', String(gymLng));
    startTransition(async () => {
      const res = await adminSaveGym(editingGym?.id ?? null, formData);
      toast(res.error ? res.error : editingGym ? 'Gym updated' : 'Gym added');
      if (!res.error) setGymFormOpen(false);
    });
  }

  function deleteGym(id: string) {
    if (!confirm('Delete this gym? This cannot be undone.')) return;
    startTransition(async () => {
      const res = await adminDeleteGym(id);
      toast(res.error ? res.error : 'Gym deleted');
    });
  }

  function openTrainerForm(trainer: any | null) {
    setEditingTrainer(trainer);
    setTrainerFormOpen(true);
  }

  function submitTrainer(formData: FormData) {
    startTransition(async () => {
      const res = await adminSaveTrainer(editingTrainer?.id ?? null, formData);
      toast(res.error ? res.error : editingTrainer ? 'Trainer updated' : 'Trainer added');
      if (!res.error) setTrainerFormOpen(false);
    });
  }

  function deleteTrainer(id: string) {
    if (!confirm('Delete this trainer? This cannot be undone.')) return;
    startTransition(async () => {
      const res = await adminDeleteTrainer(id);
      toast(res.error ? res.error : 'Trainer deleted');
    });
  }

  function cancelBooking(id: string) {
    if (!confirm('Cancel this booking?')) return;
    startTransition(async () => {
      const res = await adminCancelBooking(id);
      toast(res.error ? res.error : 'Booking cancelled');
    });
  }

  function changeUserRole(userId: string, newRole: UserRole) {
    if (userId === currentUserId && newRole !== 'admin') {
      if (!confirm("This changes your own account and you'll lose admin access. Continue?")) return;
    }
    startTransition(async () => {
      const res = await adminUpdateUserRole(userId, newRole);
      toast(res.error ? res.error : 'Role updated');
    });
  }

  return (
    <div className="admin-shell">
      <div className="admin-nav">
        <button className={pane === 'overview' ? 'active' : ''} onClick={() => setPane('overview')}>Overview</button>
        <button className={pane === 'verifications' ? 'active' : ''} onClick={() => setPane('verifications')}>Verifications</button>
        <button className={pane === 'gyms' ? 'active' : ''} onClick={() => setPane('gyms')}>Gyms</button>
        <button className={pane === 'trainers' ? 'active' : ''} onClick={() => setPane('trainers')}>Trainers</button>
        <button className={pane === 'bookings' ? 'active' : ''} onClick={() => setPane('bookings')}>Bookings</button>
        <button className={pane === 'users' ? 'active' : ''} onClick={() => setPane('users')}>Users</button>
      </div>

      <div className="admin-content">
        {pane === 'overview' && (
          <div>
            <div className="stat-strip">
              <div className="card stat-box"><div className="n">{stats.gymCount}</div><div className="l">Total gyms</div></div>
              <div className="card stat-box"><div className="n">{stats.trainerCount}</div><div className="l">Total trainers</div></div>
              <div className="card stat-box"><div className="n">{stats.bookingCount}</div><div className="l">Total bookings</div></div>
              <div className="card stat-box"><div className="n">{stats.upcomingCount}</div><div className="l">Upcoming this week</div></div>
            </div>
            <h4 style={{ fontSize: 16, marginBottom: 14 }}>Recent bookings</h4>
            <table className="admin-table">
              <thead><tr><th>Client</th><th>Trainer</th><th>Gym</th><th>Slot</th></tr></thead>
              <tbody>
                {recentBookings.map((b, i) => (
                  <tr key={i}>
                    <td>{b.client_name}</td>
                    <td>{b.trainer?.name ?? '—'}</td>
                    <td>{b.gym?.name ?? '—'}</td>
                    <td>{b.day} {b.start_time}–{b.end_time}</td>
                  </tr>
                ))}
                {recentBookings.length === 0 && (
                  <tr><td colSpan={4} className="empty-note">No bookings yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {pane === 'verifications' && (
          <div>
            <div style={{ color: 'var(--ink-faint)', fontSize: 13, marginBottom: 18 }}>
              Trainer and gym applications waiting for review. Approving a trainer publishes their profile; approving a gym publishes their listing.
            </div>
            {hasNoApplications && <div className="empty-note-lg">No pending applications right now.</div>}

            {trainerCards.map((t) => (
              <div key={t.id} className="card verify-card">
                <div className="verify-head">
                  <div>
                    <h4>{t.owner?.name ?? t.name}<span className="verify-role-pill trainer">Trainer</span></h4>
                    <div className="meta">{t.owner?.email} · applied {new Date(t.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="verify-details">
                  <div><b>Specialties:</b> {(t.specialties ?? []).join(', ') || '—'}</div>
                  <div><b>Rate:</b> MVR {t.rate ?? 0} / session</div>
                  {t.bio && <div><b>Bio:</b> {t.bio}</div>}
                </div>
                <div className="verify-docs">
                  {t.certSignedUrl && (
                    <div className="verify-doc">
                      <div className="doc-label">Certificate</div>
                      {isImagePath(t.cert_url) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={t.certSignedUrl} alt="Certificate" />
                      ) : (
                        <a href={t.certSignedUrl} target="_blank" rel="noopener noreferrer">📄 {t.cert_name || 'View file'}</a>
                      )}
                    </div>
                  )}
                </div>
                <VerifyActions userId={t.owner_id} role="trainer" />
              </div>
            ))}

            {gymCards.map((g) => (
              <div key={g.id} className="card verify-card">
                <div className="verify-head">
                  <div>
                    <h4>{g.name}<span className="verify-role-pill gym">Gym</span></h4>
                    <div className="meta">Owner: {g.owner?.name} ({g.owner?.email}) · applied {new Date(g.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="verify-details">
                  <div><b>Location:</b> {g.location}</div>
                  {g.description && <div><b>Description:</b> {g.description}</div>}
                </div>
                <div className="verify-docs">
                  {g.businessCertSignedUrl && (
                    <div className="verify-doc">
                      <div className="doc-label">Business certificate</div>
                      {isImagePath(g.business_cert_url) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.businessCertSignedUrl} alt="Business certificate" />
                      ) : (
                        <a href={g.businessCertSignedUrl} target="_blank" rel="noopener noreferrer">📄 {g.business_cert_name || 'View file'}</a>
                      )}
                    </div>
                  )}
                  {g.ownerIdSignedUrl && (
                    <div className="verify-doc">
                      <div className="doc-label">Owner ID card</div>
                      {isImagePath(g.owner_id_card_url) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.ownerIdSignedUrl} alt="Owner ID card" />
                      ) : (
                        <a href={g.ownerIdSignedUrl} target="_blank" rel="noopener noreferrer">📄 {g.owner_id_card_name || 'View file'}</a>
                      )}
                    </div>
                  )}
                </div>
                <VerifyActions userId={g.owner_id} role="gym" />
              </div>
            ))}
          </div>
        )}

        {pane === 'gyms' && (
          <div>
            <div className="admin-toolbar">
              <div style={{ color: 'var(--ink-faint)', fontSize: 13 }}>Add, edit, or remove partner gyms.</div>
              <button className="btn btn-neon btn-sm" onClick={() => openGymForm(null)}>+ Add gym</button>
            </div>

            {gymFormOpen && (
              <form action={submitGym} className="card" style={{ padding: 24, marginBottom: 22 }}>
                <div className="form-grid">
                  <div className="form-row"><label>Gym name</label><input name="name" defaultValue={editingGym?.name ?? ''} placeholder="e.g. Reef Strength Club" /></div>
                  <div className="form-row"><label>Location</label><input name="location" defaultValue={editingGym?.location ?? ''} placeholder="e.g. Malé City" /></div>
                  <div className="form-row"><label>Founded year</label><input name="founded" defaultValue={editingGym?.founded ?? ''} placeholder="e.g. 2019" /></div>
                  <div className="form-row"><label>Photo URL</label><input name="photo_url" defaultValue={editingGym?.photo_url ?? ''} placeholder="https://..." /></div>
                  <div className="form-row full"><label>Facility tags (comma separated)</label><input name="tags" defaultValue={(editingGym?.tags ?? []).join(', ')} placeholder="Pool, Sauna, Free weights" /></div>
                  <LocationPicker lat={gymLat} lng={gymLng} onChange={(la, ln) => { setGymLat(la); setGymLng(ln); }} />
                  <div className="form-row full"><label>Description</label><textarea name="description" rows={3} defaultValue={editingGym?.description ?? ''} placeholder="Short description of the gym" /></div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  <button className="btn btn-neon btn-sm" disabled={isPending}>Save gym</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setGymFormOpen(false)}>Cancel</button>
                </div>
              </form>
            )}

            <table className="admin-table">
              <thead><tr><th>Name</th><th>Location</th><th>Trainers</th><th>Founded</th><th></th></tr></thead>
              <tbody>
                {gyms.map((g) => (
                  <tr key={g.id}>
                    <td>{g.name}</td>
                    <td>{g.location}</td>
                    <td>{g.trainers?.[0]?.count ?? 0}</td>
                    <td>{g.founded ?? '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn edit" onClick={() => openGymForm(g)} title="Edit">✎</button>
                        <button className="icon-btn" onClick={() => deleteGym(g.id)} title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {gyms.length === 0 && <tr><td colSpan={5} className="empty-note">No gyms yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {pane === 'trainers' && (
          <div>
            <div className="admin-toolbar">
              <div style={{ color: 'var(--ink-faint)', fontSize: 13 }}>Add, edit, or remove trainers and their schedules.</div>
              <button className="btn btn-neon btn-sm" onClick={() => openTrainerForm(null)}>+ Add trainer</button>
            </div>

            {trainerFormOpen && (
              <form action={submitTrainer} className="card" style={{ padding: 24, marginBottom: 22 }}>
                <div className="form-grid">
                  <div className="form-row"><label>Full name</label><input name="name" defaultValue={editingTrainer?.name ?? ''} placeholder="e.g. Ahmed Rasheed" /></div>
                  <div className="form-row">
                    <label>Assigned gym</label>
                    <select name="gym_id" defaultValue={editingTrainer?.gym_id ?? ''}>
                      <option value="">Unassigned</option>
                      {gyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </div>
                  <div className="form-row"><label>Specialties (comma separated)</label><input name="specialties" defaultValue={(editingTrainer?.specialties ?? []).join(', ')} placeholder="Strength, Mobility, HIIT" /></div>
                  <div className="form-row"><label>Rate per session (MVR)</label><input name="rate" defaultValue={editingTrainer?.rate ?? ''} placeholder="e.g. 350" /></div>
                  <div className="form-row full"><label>Photo URL</label><input name="photo_url" defaultValue={editingTrainer?.photo_url ?? ''} placeholder="https://..." /></div>
                  <div className="form-row full"><label>Bio</label><textarea name="bio" rows={2} defaultValue={editingTrainer?.bio ?? ''} placeholder="Short bio / certifications" /></div>
                  <div className="form-row full"><label>Diet plan philosophy</label><textarea name="diet" rows={2} defaultValue={editingTrainer?.diet ?? ''} placeholder="e.g. High protein, low processed sugar, tailored per client goal" /></div>
                  <div className="form-row full">
                    <label>Weekly schedule (day, start, end, specialty — one per line; specialty optional)</label>
                    <textarea
                      name="schedule"
                      rows={4}
                      defaultValue={(editingTrainer?.schedule ?? [])
                        .map((s: ScheduleSlot) => `${s.day}, ${s.start}, ${s.end}${s.specialty ? `, ${s.specialty}` : ''}`)
                        .join('\n')}
                      placeholder={'Monday, 06:00, 07:00, Strength\nMonday, 17:00, 18:00, Strength\nWednesday, 06:00, 07:00, Cardio'}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  <button className="btn btn-neon btn-sm" disabled={isPending}>Save trainer</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setTrainerFormOpen(false)}>Cancel</button>
                </div>
              </form>
            )}

            <table className="admin-table">
              <thead><tr><th>Name</th><th>Gym</th><th>Specialties</th><th>Rate</th><th></th></tr></thead>
              <tbody>
                {trainers.map((t) => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{t.gym?.name ?? '—'}</td>
                    <td>{(t.specialties ?? []).join(', ')}</td>
                    <td>MVR {t.rate}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn edit" onClick={() => openTrainerForm(t)} title="Edit">✎</button>
                        <button className="icon-btn" onClick={() => deleteTrainer(t.id)} title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {trainers.length === 0 && <tr><td colSpan={5} className="empty-note">No trainers yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {pane === 'bookings' && (
          <div>
            <div style={{ color: 'var(--ink-faint)', fontSize: 13, marginBottom: 18 }}>All sessions booked through the site.</div>
            <table className="admin-table">
              <thead><tr><th>Client</th><th>Contact</th><th>Trainer</th><th>Gym</th><th>Slot</th><th>Note</th><th></th></tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>{b.client_name}</td>
                    <td>{b.client_contact}</td>
                    <td>{b.trainer?.name ?? '—'}</td>
                    <td>{b.gym?.name ?? '—'}</td>
                    <td>{b.day} {b.start_time}–{b.end_time}</td>
                    <td>{b.note || '—'}</td>
                    <td>
                      <button className="icon-btn" onClick={() => cancelBooking(b.id)} title="Cancel booking">✕</button>
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && <tr><td colSpan={7} className="empty-note">No bookings yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {pane === 'users' && (
          <div>
            <div style={{ color: 'var(--ink-faint)', fontSize: 13, marginBottom: 18 }}>
              Every registered account. Change a user&apos;s access type below — customers can be promoted to
              trainer, gym, or admin at any time.
            </div>
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Access</th><th>Status</th><th>Joined</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}{u.id === currentUserId && <span className="role-pill" style={{ marginLeft: 8 }}>You</span>}</td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        value={u.role}
                        disabled={isPending}
                        onChange={(e) => changeUserRole(u.id, e.target.value as UserRole)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>
                        ))}
                      </select>
                    </td>
                    <td>{u.status}</td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {users.length === 0 && <tr><td colSpan={5} className="empty-note">No users yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
