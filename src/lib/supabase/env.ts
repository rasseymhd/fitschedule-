/**
 * Supabase now issues "publishable" keys for new projects instead of the
 * older "anon" JWT key, under a different env var name in their own setup
 * docs. Next.js inlines `process.env.NEXT_PUBLIC_*` via static replacement,
 * so both names must be referenced literally (no dynamic lookup) for either
 * to make it into the client bundle.
 */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing Supabase env vars: set NEXT_PUBLIC_SUPABASE_URL and either ' +
        'NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    );
  }

  return { url, key };
}
