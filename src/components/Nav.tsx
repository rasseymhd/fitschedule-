'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

export default function Nav({ profile }: { profile: Profile | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function logout() {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  let rolePill: string | null = null;
  if (profile?.role === 'admin') rolePill = 'Admin';
  else if (profile?.role === 'trainer') rolePill = `Trainer${profile.status !== 'active' ? ' · Pending' : ''}`;
  else if (profile?.role === 'gym') rolePill = `Gym${profile.status !== 'active' ? ' · Pending' : ''}`;

  return (
    <header>
      <div className="topbar">
        <Link href="/" className="logo">
          Fit<span>Schedule</span>
        </Link>
        <nav className="main">
          <Link href="/" className={isActive('/') ? 'active' : ''}>Home</Link>
          <Link href="/gyms" className={isActive('/gyms') ? 'active' : ''}>Gyms</Link>
          <Link href="/trainers" className={isActive('/trainers') ? 'active' : ''}>Trainers</Link>
          {profile?.role === 'trainer' && profile.status === 'active' && (
            <Link href="/dashboard/trainer" className={isActive('/dashboard/trainer') ? 'active' : ''}>
              My Dashboard
            </Link>
          )}
          {profile?.role === 'gym' && profile.status === 'active' && (
            <Link href="/dashboard/gym" className={isActive('/dashboard/gym') ? 'active' : ''}>
              My Gym
            </Link>
          )}
          {profile?.role === 'admin' && (
            <Link href="/admin" className={isActive('/admin') ? 'active' : ''}>Admin</Link>
          )}
        </nav>
        <div className="auth-area">
          {profile ? (
            <>
              <span className="auth-name">
                Hi, <b>{profile.name}</b>
                {rolePill && <span className="role-pill">{rolePill}</span>}
              </span>
              <button className="btn btn-outline btn-sm" onClick={logout}>Log out</button>
            </>
          ) : (
            <Link href="/login" className="btn btn-outline btn-sm">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
