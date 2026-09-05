'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError || !data.user) {
      setError('Incorrect email or password.');
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();

    let destination = '/';
    if (profile) {
      if (profile.role === 'admin') destination = '/admin';
      else if ((profile.role === 'trainer' || profile.role === 'gym') && profile.status !== 'active') destination = '/pending';
      else if (profile.role === 'trainer') destination = '/dashboard/trainer';
      else if (profile.role === 'gym') destination = '/dashboard/gym';
    }

    // Full navigation rather than router.push(): guarantees a fresh request
    // (no stale Next.js Router Cache entry from a route prefetched before
    // login) so the destination's server components see the new session.
    window.location.href = destination;
  }

  return (
    <div className="wrap auth-shell">
      <div className="card auth-card">
        <h2>Welcome back</h2>
        <p className="auth-sub">Log in to manage your bookings or, if you&apos;re staff, to reach your dashboard.</p>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-row">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          <button className="btn btn-neon" disabled={loading}>{loading ? 'Logging in…' : 'Log in'}</button>
        </form>
        <div className="auth-switch">
          New here? <Link href="/register">Create an account</Link>
        </div>
        <div className="auth-hint">
          After running <code>supabase/schema.sql</code>, promote a user to admin with:
          <br />
          <code>update profiles set role=&apos;admin&apos;, status=&apos;active&apos; where email=&apos;you@example.com&apos;;</code>
        </div>
      </div>
    </div>
  );
}
