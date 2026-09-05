'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type Role = 'customer' | 'trainer' | 'gym';

async function uploadDoc(supabase: ReturnType<typeof createClient>, userId: string, file: File, label: string) {
  const ext = file.name.split('.').pop();
  const path = `${userId}/${label}.${ext}`;
  const { error } = await supabase.storage.from('verification-docs').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('verification-docs').getPublicUrl(path);
  // Bucket is private — getPublicUrl still returns a URL shape, but only signed
  // URLs (or an authenticated fetch) will actually resolve it. Store the path;
  // the admin verification page creates signed URLs to preview it.
  return { path, url: data.publicUrl, name: file.name };
}

export default function RegisterPage() {
  const [role, setRole] = useState<Role>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // trainer fields
  const [specialties, setSpecialties] = useState('');
  const [rate, setRate] = useState('');
  const [bio, setBio] = useState('');
  const [certFile, setCertFile] = useState<File | null>(null);

  // gym fields
  const [gymName, setGymName] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [businessCertFile, setBusinessCertFile] = useState<File | null>(null);
  const [ownerIdFile, setOwnerIdFile] = useState<File | null>(null);

  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name || !email || !password) return setError('Please fill in all fields.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    if (role === 'trainer' && (!specialties.trim() || !certFile)) {
      return setError('Add at least one specialty and upload your certificate.');
    }
    if (role === 'gym' && (!gymName.trim() || !location.trim() || !businessCertFile || !ownerIdFile)) {
      return setError('Gym name, location, business certificate and owner ID are all required.');
    }

    setLoading(true);

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, role } }
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    const user = signUpData.user;
    if (!user) {
      setError('Something went wrong creating your account.');
      setLoading(false);
      return;
    }

    // If email confirmation is required, there's no session yet — uploads
    // and table inserts (governed by RLS) will fail until the user confirms
    // and logs in. We tell them to do that instead of erroring out.
    if (!signUpData.session) {
      setLoading(false);
      router.push('/login?confirm=1');
      return;
    }

    try {
      if (role === 'trainer' && certFile) {
        const cert = await uploadDoc(supabase, user.id, certFile, 'cert');
        const { error: insertError } = await supabase.from('trainers').insert({
          owner_id: user.id,
          name,
          specialties: specialties.split(',').map((s) => s.trim()).filter(Boolean),
          rate: parseFloat(rate) || 0,
          bio,
          status: 'pending',
          cert_url: cert.path,
          cert_name: cert.name
        });
        if (insertError) throw insertError;
      } else if (role === 'gym' && businessCertFile && ownerIdFile) {
        const [cert, idCard] = await Promise.all([
          uploadDoc(supabase, user.id, businessCertFile, 'business-cert'),
          uploadDoc(supabase, user.id, ownerIdFile, 'owner-id')
        ]);
        const { error: insertError } = await supabase.from('gyms').insert({
          owner_id: user.id,
          name: gymName,
          location,
          description: desc,
          status: 'pending',
          business_cert_url: cert.path,
          business_cert_name: cert.name,
          owner_id_card_url: idCard.path,
          owner_id_card_name: idCard.name
        });
        if (insertError) throw insertError;
      }
    } catch (err: any) {
      setError(`Account created, but your application failed to submit: ${err.message}. Please contact support.`);
      setLoading(false);
      return;
    }

    setLoading(false);
    router.refresh();
    if (role === 'customer') router.push('/');
    else router.push('/pending');
  }

  return (
    <div className="wrap auth-shell">
      <div className="card auth-card" style={{ maxWidth: 460 }}>
        <h2>Create your account</h2>
        <p className="auth-sub">Choose an account type, then fill in your details.</p>
        {error && <div className="auth-error">{error}</div>}

        <div className="role-picker">
          {(['customer', 'trainer', 'gym'] as Role[]).map((r) => (
            <button key={r} type="button" className={role === r ? 'active' : ''} onClick={() => setRole(r)}>
              {r[0].toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row"><label>Full name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></div>
          <div className="form-row"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
          <div className="form-row"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" /></div>
          <div className="form-row"><label>Confirm password</label><input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" /></div>

          {role === 'trainer' && (
            <div className="role-fields">
              <p className="role-note">
                Trainer accounts require ID verification. Submit your certificate — an admin will review and
                approve your application before your public trainer profile goes live.
              </p>
              <div className="form-row"><label>Specialties (comma separated)</label><input value={specialties} onChange={(e) => setSpecialties(e.target.value)} placeholder="Strength, HIIT, Nutrition" /></div>
              <div className="form-row"><label>Rate per session (MVR)</label><input value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 300" /></div>
              <div className="form-row"><label>Short bio</label><textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Certifications, experience, coaching style" /></div>
              <div className="form-row file-row">
                <label>Training certificate (image or PDF)</label>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setCertFile(e.target.files?.[0] || null)} />
              </div>
            </div>
          )}

          {role === 'gym' && (
            <div className="role-fields">
              <p className="role-note">
                Gym accounts require verification. Submit your business certificate and the owner&apos;s ID
                card — an admin will review and approve before your gym listing goes live.
              </p>
              <div className="form-row"><label>Gym name</label><input value={gymName} onChange={(e) => setGymName(e.target.value)} placeholder="e.g. Reef Strength Club" /></div>
              <div className="form-row"><label>Location</label><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Malé City" /></div>
              <div className="form-row"><label>Short description</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What makes this gym worth training at" /></div>
              <div className="form-row file-row">
                <label>Business certificate (image or PDF)</label>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setBusinessCertFile(e.target.files?.[0] || null)} />
              </div>
              <div className="form-row file-row">
                <label>Owner ID card (image or PDF)</label>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setOwnerIdFile(e.target.files?.[0] || null)} />
              </div>
            </div>
          )}

          <button className="btn btn-neon" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
        <div className="auth-switch">
          Already have an account? <Link href="/login">Log in</Link>
        </div>
      </div>
    </div>
  );
}
