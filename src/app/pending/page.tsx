import { redirect } from 'next/navigation';
import { getCurrentProfile } from '@/lib/supabase/server';

export default async function PendingPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect('/login');
  if (profile.status === 'active') redirect('/');

  const roleLabel = profile.role === 'trainer' ? 'trainer' : 'gym';
  const isRejected = profile.status === 'rejected';

  return (
    <div className="wrap">
      <div className="card status-banner">
        <div className="icon">{isRejected ? '✕' : '⏳'}</div>
        <h2>{isRejected ? 'Application not approved' : 'Your application is under review'}</h2>
        <p>
          Thanks for registering as a {roleLabel} with FitSchedule, {profile.name}.{' '}
          {isRejected
            ? 'An admin reviewed your submitted documents and this application was not approved. You can contact support for details.'
            : "An admin will review your submitted documents shortly. You'll get full dashboard access as soon as it's approved."}
        </p>
        <div className={`status-pill ${isRejected ? 'rejected' : 'pending'}`}>
          {isRejected ? 'Application rejected' : 'Pending review'}
        </div>
      </div>
    </div>
  );
}
