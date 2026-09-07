import type { Metadata } from 'next';
import './globals.css';
import Nav from '@/components/Nav';
import ToastProvider from '@/components/ToastProvider';
import { getCurrentProfile } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'FitSchedule — Find Your Gym. Book Your Coach.',
  description: 'Every gym. Every coach. One booking.'
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();

  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <Nav profile={profile} />
          {children}
          <footer>
            <div className="fname">
              Fit<span>Schedule</span>
            </div>
            <div style={{ marginTop: 20 }}>
              A centralised directory for gyms and personal trainers.
            </div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
