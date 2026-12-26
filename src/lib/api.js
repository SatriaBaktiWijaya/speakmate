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
    const data = await res.json().catch(() => ({}));
    return {
      hasServerApiKey: Boolean(data.hasServerApiKey ?? data.hasEnvApiKey),
      usingEdgeFunctions: isSupabaseConfigured,
    };
  } catch {
    return { hasServerApiKey: false, usingEdgeFunctions: isSupabaseConfigured };
  }
}

export async function requestLiveCredentials(sessionConfig = {}, customApiKey = '') {
  const payload = {
    category: typeof sessionConfig?.category === 'string' ? sessionConfig.category : 'Grammar Corrector',
    level: typeof sessionConfig?.level === 'string' ? sessionConfig.level : 'Intermediate',
    strictness: typeof sessionConfig?.strictness === 'string' ? sessionConfig.strictness : 'Balanced',
    languageMode: typeof sessionConfig?.languageMode === 'string' ? sessionConfig.languageMode : 'bilingual',
    voiceName: typeof sessionConfig?.voiceName === 'string' ? sessionConfig.voiceName : 'Aoede',
    customContext:
      typeof sessionConfig?.customContext === 'string'
        ? sessionConfig.customContext.trim().slice(0, 3000)
        : '',
  };

  // If Supabase Edge Functions are configured, always mint a short-lived server-locked
  // ephemeral token so the master GEMINI_API_KEY never touches the browser.
  if (isSupabaseConfigured && SUPABASE_URL) {
    const headers = await buildHeaders(customApiKey);
    const res = await fetch(`${SUPABASE_URL}/functions/v1/speakmate-live-token`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Gagal mendapatkan ephemeral token Gemini Live.');
      err.status = res.status;
      throw err;
    }
    return {
      token: data.token,
      apiVersion: data.apiVersion || 'v1beta',
      model: data.model || 'models/gemini-4-live',
      locked: Boolean(data.locked),
      lockedSetup: data.lockedSetup || null,
    };
  }

  // Local Vite dev fallback: mint ephemeral token server-side (never exposes raw .env key)
  if (customApiKey?.trim()) {
    return { apiKey: customApiKey.trim(), model: 'models/gemini-4-live', locked: false };
  }
  const res = await fetch('/api/live-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'API Key belum tersedia.');
    err.status = res.status;
    throw err;
  }
  return {
    token: data.token,
    apiVersion: data.apiVersion || 'v1beta',
    model: data.model || 'models/gemini-4-live',
    locked: Boolean(data.locked),
    lockedSetup: data.lockedSetup || null,
  };
}

export async function callPracticeApi(payload, customApiKey = '') {
  const headers = await buildHeaders(customApiKey);
  const res = await fetch(edgeUrl('speakmate-practice', '/api/practice'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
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
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Gagal membuat kesimpulan sesi.');
  return data;
}
