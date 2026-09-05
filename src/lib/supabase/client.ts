import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/lib/types';
import { getSupabaseEnv } from './env';

/**
 * Use this in Client Components ('use client').
 * Safe to call multiple times — @supabase/ssr reuses the underlying client.
 */
export function createClient() {
  const { url, key } = getSupabaseEnv();
  return createBrowserClient<Database>(url, key);
}
