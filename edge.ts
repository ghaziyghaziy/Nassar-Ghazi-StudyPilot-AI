import { supabase, supabaseUrl } from './supabase';

// Typed wrapper for invoking a Supabase edge function with JWT auth.
// Returns parsed JSON on success, throws on non-2xx or malformed body.
export async function callEdgeFunction<T>(
  slug: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token;

  const url = `${supabaseUrl}/functions/v1/${slug}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken ?? ''}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Edge function ${slug} returned non-JSON (${res.status}): ${text.slice(0, 200)}`);
  }

  if (!res.ok) {
    const errMsg = (json as { error?: string })?.error ?? `Request failed (${res.status})`;
    throw new Error(errMsg);
  }

  return json as T;
}

export interface AiTutorResult {
  answer: string;
  retrieved: number;
  sources?: { chunk_index: number; similarity: number }[];
}
