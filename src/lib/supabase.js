import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function mapSupabaseUser(authUser) {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  const email = authUser.email || '';
  const fallbackName = email ? email.split('@')[0] : 'User';
  return {
    id: authUser.id,
    name: meta.full_name || meta.name || fallbackName,
    email,
    avatarUrl: meta.avatar_url || meta.picture || '',
    provider: authUser.app_metadata?.provider || 'email',
    isCloud: true,
  };
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) throw error;
}

export async function signInWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password, name) {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data;
}

export async function signOutSupabase() {
  if (!supabase) return;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  } catch {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {}
  }
}

export async function upsertUserProfile(user) {
  if (!supabase || !user?.isCloud) return;
  await supabase.from('profiles').upsert(
    {
      id: user.id,
      display_name: user.name,
      avatar_url: user.avatarUrl || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
}

function rowToSession(row) {
  const turns = Array.isArray(row.turns) ? row.turns : [];
  return {
    id: row.id,
    category: row.category,
    level: row.level,
    languageMode: row.language_mode,
    customContext: row.custom_context || '',
    missions: Array.isArray(row.missions) ? row.missions : [],
    fluency: row.fluency && typeof row.fluency === 'object' ? row.fluency : null,
    durationSec: row.duration_sec || 0,
    turnsCount: row.turns_count || turns.length,
    turns,
    lastCorrected: turns[turns.length - 1]?.corrected || '',
    createdAt: new Date(row.created_at).getTime(),
    report: {
      score: row.score || 0,
      summary: row.summary || '',
      strengths: Array.isArray(row.strengths) ? row.strengths : [],
      improvements: Array.isArray(row.improvements) ? row.improvements : [],
      keyCorrections: Array.isArray(row.key_corrections) ? row.key_corrections : [],
    },
  };
}

export async function fetchCloudSessions(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from('practice_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(24);
  if (error) {
    console.error('[Supabase] fetchCloudSessions error:', error.message);
    return [];
  }
  return (data || []).map(rowToSession);
}

export async function saveCloudSession(userId, session, turns = []) {
  if (!supabase || !userId) return null;
  const report = session.report || {};
  const { data, error } = await supabase
    .from('practice_sessions')
    .insert({
      user_id: userId,
      category: session.category,
      level: session.level || 'Intermediate',
      language_mode: session.languageMode || 'bilingual',
      custom_context: session.customContext || null,
      missions: Array.isArray(session.missions) ? session.missions : [],
      fluency: session.fluency && typeof session.fluency === 'object' ? session.fluency : {},
      duration_sec: session.durationSec || 0,
      turns_count: session.turnsCount || turns.length,
      score: typeof report.score === 'number' ? report.score : null,
      summary: report.summary || null,
      strengths: report.strengths || [],
      improvements: report.improvements || [],
      key_corrections: report.keyCorrections || [],
      turns,
    })
    .select()
    .single();
  if (error) {
    console.error('[Supabase] saveCloudSession error:', error.message);
    return null;
  }
  return rowToSession(data);
}

export async function clearCloudSessions(userId) {
  if (!supabase || !userId) return;
  const { error } = await supabase
    .from('practice_sessions')
    .delete()
    .eq('user_id', userId);
  if (error) {
    console.error('[Supabase] clearCloudSessions error:', error.message);
  }
}
