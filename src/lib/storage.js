const SESSION_KEY = 'speakmate_user_session_v1';
const HISTORY_PREFIX = 'speakmate_history_v1_';
const PENDING_SUMMARY_KEY = 'speakmate_pending_summary_v1';

export function loadPendingSummary() {
  try {
    const raw = sessionStorage.getItem(PENDING_SUMMARY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function savePendingSummary(session) {
  try {
    if (!session) {
      sessionStorage.removeItem(PENDING_SUMMARY_KEY);
    } else {
      sessionStorage.setItem(PENDING_SUMMARY_KEY, JSON.stringify(session));
    }
  } catch {}
}

export function loadUserSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveUserSession(user) {
  try {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {}
}

export function loadUserHistory(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${HISTORY_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveUserHistory(userId, items) {
  if (!userId) return;
  try {
    localStorage.setItem(`${HISTORY_PREFIX}${userId}`, JSON.stringify(items.slice(0, 24)));
  } catch {}
}

export function clearUserHistory(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(`${HISTORY_PREFIX}${userId}`);
  } catch {}
}

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
