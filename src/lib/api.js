import { isSupabaseConfigured, supabase } from './supabase';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function buildHeaders(customApiKey = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (isSupabaseConfigured && SUPABASE_KEY) {
    headers.apikey = SUPABASE_KEY;
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }
  if (customApiKey?.trim()) {
    headers['x-gemini-api-key'] = customApiKey.trim();
  }
  return headers;
}

function edgeUrl(fnName, localPath) {
  if (isSupabaseConfigured && SUPABASE_URL) {
    return `${SUPABASE_URL}/functions/v1/${fnName}`;
  }
  return localPath;
}

export async function fetchApiStatus() {
  try {
    const url = edgeUrl('speakmate-live-token', '/api/config');
    const headers = isSupabaseConfigured && SUPABASE_KEY ? { apikey: SUPABASE_KEY } : {};
    const res = await fetch(url, { method: 'GET', headers });
    const data = await res.json();
    return {
      hasServerApiKey: Boolean(data.hasServerApiKey ?? data.hasEnvApiKey),
      usingEdgeFunctions: isSupabaseConfigured,
    };
  } catch {
    return { hasServerApiKey: false, usingEdgeFunctions: isSupabaseConfigured };
  }
}

export async function requestLiveCredentials(customApiKey = '') {
  // If Supabase Edge Functions are configured, always mint a short-lived ephemeral token
  // so the master GEMINI_API_KEY never touches the browser.
  if (isSupabaseConfigured && SUPABASE_URL) {
    const headers = await buildHeaders(customApiKey);
    const res = await fetch(`${SUPABASE_URL}/functions/v1/speakmate-live-token`, {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mendapatkan ephemeral token Gemini Live.');
    }
    return {
      token: data.token,
      apiVersion: data.apiVersion || 'v1beta',
      model: data.model || 'models/gemini-4-live',
    };
  }

  // Local Vite dev fallback
  if (customApiKey?.trim()) {
    return { apiKey: customApiKey.trim(), model: 'models/gemini-4-live' };
  }
  const res = await fetch('/api/live-session');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'API Key belum tersedia.');
  return { apiKey: data.apiKey, model: data.model || 'models/gemini-4-live' };
}

export async function callPracticeApi(payload, customApiKey = '') {
  const headers = await buildHeaders(customApiKey);
  const res = await fetch(edgeUrl('speakmate-practice', '/api/practice'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Gagal memproses kalimat.');
  return data;
}

export async function callSummaryApi(payload, customApiKey = '') {
  const headers = await buildHeaders(customApiKey);
  const res = await fetch(edgeUrl('speakmate-summary', '/api/session-summary'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Gagal membuat kesimpulan sesi.');
  return data;
}
