import { redirect } from 'next/navigation';
import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import VerifyActions from '@/components/VerifyActions';

async function signedDocUrl(supabase: Awaited<ReturnType<typeof createClient>>, path: string | null) {
  if (!path) return null;
  const { data } = await supabase.storage.from('verification-docs').createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}

function isImagePath(path: string | null) {
  if (!path) return false;
  return /\.(png|jpe?g|gif|webp)$/i.test(path);
}

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.role !== 'admin') redirect('/');

  const supabase = await createClient();

  const [{ count: gymCount }, { count: trainerCount }, { count: bookingCount }, { data: pendingTrainers }, { data: pendingGyms }] =
    await Promise.all([
      supabase.from('gyms').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('trainers').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('bookings').select('*', { count: 'exact', head: true }),
      supabase
        .from('trainers')
        .select('*, owner:profiles!trainers_owner_id_fkey(id, name, email, created_at)')
        .eq('status', 'pending'),
      supabase
        .from('gyms')
        .select('*, owner:profiles!gyms_owner_id_fkey(id, name, email, created_at)')
        .eq('status', 'pending')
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

  const hasNone = trainerCards.length === 0 && gymCards.length === 0;

  return (
    <div className="wrap" style={{ paddingTop: 36, paddingBottom: 60 }}>
      <div className="block-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 24 }}>
        <div>
          <h2>Admin Console</h2>
          <p>Review pending applications and keep an eye on overall activity.</p>
        </div>
      </div>

      <div className="stat-strip" style={{ marginTop: 26 }}>
        <div className="card stat-box"><div className="n">{gymCount ?? 0}</div><div className="l">Active gyms</div></div>
        <div className="card stat-box"><div className="n">{trainerCount ?? 0}</div><div className="l">Active trainers</div></div>
        <div className="card stat-box"><div className="n">{bookingCount ?? 0}</div><div className="l">Total bookings</div></div>
        <div className="card stat-box"><div className="n">{trainerCards.length + gymCards.length}</div><div className="l">Pending applications</div></div>
      </div>

      <h4 style={{ fontSize: 18, margin: '10px 0 16px' }}>Verifications</h4>
      {hasNone && <div className="empty-note-lg">No pending applications right now.</div>}

      {trainerCards.map((t: any) => (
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

      {gymCards.map((g: any) => (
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
  );
}
