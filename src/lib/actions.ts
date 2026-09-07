'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { ScheduleSlot } from '@/lib/types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function nextDateForWeekday(dayName: string): string {
  const targetIdx = DAY_NAMES.indexOf(dayName);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = (targetIdx - today.getDay() + 7) % 7;
  const d = new Date(today);
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

async function requireProfile() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) throw new Error('Profile not found');
  return { supabase, profile };
}

async function requireAdmin() {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin') throw new Error('Admins only');
  return { supabase, profile };
}

// ---------------------------------------------------------------------
// BOOKINGS
// ---------------------------------------------------------------------
export async function createBooking(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Please log in to book a session.' };

  const trainerId = String(formData.get('trainer_id'));
  const gymId = formData.get('gym_id') ? String(formData.get('gym_id')) : null;
  const day = String(formData.get('day'));
  const start = String(formData.get('start'));
  const end = String(formData.get('end'));
  const clientName = String(formData.get('client_name') || '').trim();
  const clientContact = String(formData.get('client_contact') || '').trim();
  const note = String(formData.get('note') || '').trim();

  if (!clientName || !clientContact) return { error: 'Fill in your name and contact.' };

  const { error } = await supabase.from('bookings').insert({
    trainer_id: trainerId,
    gym_id: gymId,
    customer_id: user.id,
    client_name: clientName,
    client_contact: clientContact,
    note,
    day,
    start_time: start,
    end_time: end,
    booking_date: nextDateForWeekday(day)
  });

  if (error) {
    if (error.code === '23505') return { error: 'That slot was just booked by someone else. Pick another.' };
    return { error: error.message };
  }

  revalidatePath(`/trainers/${trainerId}`);
  return { success: true };
}

// ---------------------------------------------------------------------
// ADMIN: VERIFICATIONS
// ---------------------------------------------------------------------
export async function approveTrainer(userId: string) {
  const { supabase } = await requireAdmin();

  const { data: trainer, error } = await supabase
    .from('trainers')
    .update({ status: 'active' })
    .eq('owner_id', userId)
    .select()
    .single();
  if (error) return { error: error.message };

  await supabase.from('profiles').update({ status: 'active' }).eq('id', userId);
  revalidatePath('/admin');
  return { success: true, trainer };
}

export async function approveGym(userId: string) {
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from('gyms').update({ status: 'active' }).eq('owner_id', userId);
  if (error) return { error: error.message };

  await supabase.from('profiles').update({ status: 'active' }).eq('id', userId);
  revalidatePath('/admin');
  return { success: true };
}

export async function rejectApplication(userId: string, role: 'trainer' | 'gym') {
  const { supabase } = await requireAdmin();

  const table = role === 'trainer' ? 'trainers' : 'gyms';
  const { error } = await supabase.from(table).update({ status: 'rejected' }).eq('owner_id', userId);
  if (error) return { error: error.message };

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ status: 'rejected' })
    .eq('id', userId);
  if (profileError) return { error: profileError.message };

  revalidatePath('/admin');
  return { success: true };
}

// ---------------------------------------------------------------------
// ADMIN: GYMS
// ---------------------------------------------------------------------
export async function adminSaveGym(gymId: string | null, formData: FormData) {
  const { supabase } = await requireAdmin();

  const name = String(formData.get('name') || '').trim();
  const location = String(formData.get('location') || '').trim();
  const founded = parseInt(String(formData.get('founded') || '')) || null;
  const photoUrl = String(formData.get('photo_url') || '').trim() || null;
  const tags = String(formData.get('tags') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const lat = parseFloat(String(formData.get('lat') || '4.1755'));
  const lng = parseFloat(String(formData.get('lng') || '73.5093'));
  const description = String(formData.get('description') || '').trim();

  if (!name || !location) return { error: 'Gym name and location are required.' };

  const payload = { name, location, founded, photo_url: photoUrl, tags, lat, lng, description };
  const { error } = gymId
    ? await supabase.from('gyms').update(payload).eq('id', gymId)
    : await supabase.from('gyms').insert({ ...payload, status: 'active' as const });
  if (error) return { error: error.message };

  revalidatePath('/admin');
  revalidatePath('/gyms');
  return { success: true };
}

export async function adminDeleteGym(gymId: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('gyms').delete().eq('id', gymId);
  if (error) return { error: error.message };

  revalidatePath('/admin');
  revalidatePath('/gyms');
  return { success: true };
}

// ---------------------------------------------------------------------
// ADMIN: TRAINERS
// ---------------------------------------------------------------------
export async function adminSaveTrainer(trainerId: string | null, formData: FormData) {
  const { supabase } = await requireAdmin();

  const name = String(formData.get('name') || '').trim();
  const gymId = formData.get('gym_id') ? String(formData.get('gym_id')) : null;
  const specialties = String(formData.get('specialties') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const rate = parseFloat(String(formData.get('rate') || '0')) || 0;
  const photoUrl = String(formData.get('photo_url') || '').trim() || null;
  const bio = String(formData.get('bio') || '').trim();
  const diet = String(formData.get('diet') || '').trim();
  const scheduleRaw = String(formData.get('schedule') || '');

  const schedule: ScheduleSlot[] = scheduleRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [day, start, end, specialty] = line.split(',').map((s) => s.trim());
      return { day: day || '', start: start || '', end: end || '', specialty: specialty || undefined };
    })
    .filter((s) => s.day && s.start && s.end);

  if (!name || specialties.length === 0) return { error: 'Name and at least one specialty are required.' };

  const payload = { name, gym_id: gymId, specialties, rate, photo_url: photoUrl, bio, diet, schedule };
  const { error } = trainerId
    ? await supabase.from('trainers').update(payload).eq('id', trainerId)
    : await supabase.from('trainers').insert({ ...payload, status: 'active' as const });
  if (error) return { error: error.message };

  revalidatePath('/admin');
  revalidatePath('/trainers');
  return { success: true };
}

export async function adminDeleteTrainer(trainerId: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('trainers').delete().eq('id', trainerId);
  if (error) return { error: error.message };

  revalidatePath('/admin');
  revalidatePath('/trainers');
  return { success: true };
}

// ---------------------------------------------------------------------
// ADMIN: BOOKINGS
// ---------------------------------------------------------------------
export async function adminCancelBooking(bookingId: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
  if (error) return { error: error.message };

  revalidatePath('/admin');
  return { success: true };
}

// ---------------------------------------------------------------------
// ADMIN: USERS
// ---------------------------------------------------------------------
export async function adminUpdateUserRole(userId: string, newRole: 'customer' | 'trainer' | 'gym' | 'admin') {
  const { supabase } = await requireAdmin();

  const { data: targetProfile } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (!targetProfile) return { error: 'User not found.' };

  const { error } = await supabase.from('profiles').update({ role: newRole, status: 'active' }).eq('id', userId);
  if (error) return { error: error.message };

  // Trainer/gym dashboards look up their row by owner_id — if this user has
  // never had one (e.g. they were a customer), create a minimal one now so
  // the role change actually grants a working dashboard instead of leaving
  // them stuck on the pending-review screen.
  if (newRole === 'trainer') {
    const { data: existing } = await supabase.from('trainers').select('id').eq('owner_id', userId).maybeSingle();
    if (existing) {
      await supabase.from('trainers').update({ status: 'active' }).eq('id', existing.id);
    } else {
      const { error: insertError } = await supabase
        .from('trainers')
        .insert({ owner_id: userId, name: targetProfile.name, status: 'active' as const });
      if (insertError) return { error: insertError.message };
    }
  } else if (newRole === 'gym') {
    const { data: existing } = await supabase.from('gyms').select('id').eq('owner_id', userId).maybeSingle();
    if (existing) {
      await supabase.from('gyms').update({ status: 'active' }).eq('id', existing.id);
    } else {
      const { error: insertError } = await supabase
        .from('gyms')
        .insert({ owner_id: userId, name: targetProfile.name, location: 'Unknown', status: 'active' as const });
      if (insertError) return { error: insertError.message };
    }
  }

  revalidatePath('/admin');
  return { success: true };
}

// ---------------------------------------------------------------------
// TRAINER DASHBOARD
// ---------------------------------------------------------------------
export async function saveTrainerProfile(formData: FormData) {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'trainer') return { error: 'Trainers only' };

  const name = String(formData.get('name') || '').trim();
  const gymId = formData.get('gym_id') ? String(formData.get('gym_id')) : null;
  const specialties = String(formData.get('specialties') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const rate = parseFloat(String(formData.get('rate') || '0')) || 0;
  const photoUrl = String(formData.get('photo_url') || '').trim() || null;
  const bio = String(formData.get('bio') || '').trim();
  const diet = String(formData.get('diet') || '').trim();
  const scheduleRaw = String(formData.get('schedule') || '');

  const schedule: ScheduleSlot[] = scheduleRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [day, start, end, specialty] = line.split(',').map((s) => s.trim());
      return { day: day || '', start: start || '', end: end || '', specialty: specialty || undefined };
    })
    .filter((s) => s.day && s.start && s.end);

  if (!name || specialties.length === 0) return { error: 'Name and at least one specialty are required.' };

  const { error } = await supabase
    .from('trainers')
    .update({ name, gym_id: gymId, specialties, rate, photo_url: photoUrl, bio, diet, schedule })
    .eq('owner_id', profile.id);
  if (error) return { error: error.message };

  if (name !== profile.name) {
    await supabase.from('profiles').update({ name }).eq('id', profile.id);
  }

  revalidatePath('/dashboard/trainer');
  revalidatePath('/trainers');
  return { success: true };
}

export async function saveTrainerPlans(formData: FormData) {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'trainer') return { error: 'Trainers only' };

  const workoutPlan = String(formData.get('workout_plan') || '').trim();
  const mealPlan = String(formData.get('meal_plan') || '').trim();

  const { error } = await supabase
    .from('trainers')
    .update({ workout_plan: workoutPlan, meal_plan: mealPlan })
    .eq('owner_id', profile.id);
  if (error) return { error: error.message };

  revalidatePath('/dashboard/trainer');
  return { success: true };
}

// ---------------------------------------------------------------------
// GYM DASHBOARD
// ---------------------------------------------------------------------
export async function saveGymDetails(formData: FormData) {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'gym') return { error: 'Gym accounts only' };

  const name = String(formData.get('name') || '').trim();
  const location = String(formData.get('location') || '').trim();
  const founded = parseInt(String(formData.get('founded') || '')) || null;
  const photoUrl = String(formData.get('photo_url') || '').trim() || null;
  const tags = String(formData.get('tags') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const lat = parseFloat(String(formData.get('lat') || '4.1755'));
  const lng = parseFloat(String(formData.get('lng') || '73.5093'));
  const description = String(formData.get('description') || '').trim();

  if (!name || !location) return { error: 'Gym name and location are required.' };

  const { error } = await supabase
    .from('gyms')
    .update({ name, location, founded, photo_url: photoUrl, tags, lat, lng, description })
    .eq('owner_id', profile.id);
  if (error) return { error: error.message };

  revalidatePath('/dashboard/gym');
  revalidatePath('/gyms');
  return { success: true };
}
