function toLocalDayKey(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStreak(sessions = []) {
  if (!sessions.length) return { current: 0, practicedToday: false };

  const days = new Set(
    sessions.map((s) => toLocalDayKey(s.createdAt || Date.now()))
  );

  const today = new Date();
  const todayKey = toLocalDayKey(today.getTime());
  const practicedToday = days.has(todayKey);

  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!practicedToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (days.has(toLocalDayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current: streak, practicedToday };
}

export function computeDashboardMetrics(sessions = []) {
  const { current: streakDays, practicedToday } = computeStreak(sessions);
  const totalSessions = sessions.length;
  const totalSeconds = sessions.reduce((acc, s) => acc + (Number(s.durationSec) || 0), 0);
  const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));

  const scored = sessions.filter((s) => typeof s.report?.score === 'number' && s.report.score > 0);
  const avgScore = scored.length
    ? Math.round(scored.reduce((acc, s) => acc + s.report.score, 0) / scored.length)
    : 0;

  // Chronological last 10 scored sessions for sparkline
  const trend = scored
    .slice(0, 10)
    .reverse()
    .map((s, i) => ({
      id: s.id || i,
      score: s.report.score,
      category: s.category,
      date: new Date(s.createdAt || Date.now()).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      }),
    }));

  // Per-category stats
  const byCat = new Map();
  for (const s of sessions) {
    const key = s.category || 'Lainnya';
    const cur = byCat.get(key) || { category: key, count: 0, scoreSum: 0, scoredCount: 0 };
    cur.count += 1;
    if (s.report?.score > 0) {
      cur.scoreSum += s.report.score;
      cur.scoredCount += 1;
    }
    byCat.set(key, cur);
  }

  const categoryStats = Array.from(byCat.values())
    .map((c) => ({
      category: c.category,
      count: c.count,
      avgScore: c.scoredCount ? Math.round(c.scoreSum / c.scoredCount) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Build deduplicated Personal Correction Bank
  const seen = new Set();
  const corrections = [];

  for (const s of sessions) {
    const dateLabel = new Date(s.createdAt || Date.now()).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });

    // From structured turns
    if (Array.isArray(s.turns)) {
      for (const t of s.turns) {
        const orig = (t.original || '').trim();
        const fixed = (t.corrected || '').trim();
        if (!orig || !fixed || orig.toLowerCase() === fixed.toLowerCase()) continue;
        const sig = `${orig.toLowerCase()}|${fixed.toLowerCase()}`;
        if (seen.has(sig)) continue;
        seen.add(sig);
        corrections.push({
          id: `${s.id}_${corrections.length}`,
          original: orig,
          corrected: fixed,
          note: t.explanation || '',
          category: s.category,
          date: dateLabel,
        });
      }
    }

    // From summary keyCorrections ("orig → fixed")
    if (Array.isArray(s.report?.keyCorrections)) {
      for (const line of s.report.keyCorrections) {
        if (typeof line !== 'string') continue;
        const parts = line.split(/→|->/);
        if (parts.length < 2) continue;
        const orig = parts[0].trim();
        const fixed = parts.slice(1).join('→').trim();
        if (!orig || !fixed) continue;
        const sig = `${orig.toLowerCase()}|${fixed.toLowerCase()}`;
        if (seen.has(sig)) continue;
        seen.add(sig);
        corrections.push({
          id: `${s.id}_k_${corrections.length}`,
          original: orig,
          corrected: fixed,
          note: '',
          category: s.category,
          date: dateLabel,
        });
      }
    }
  }

  return {
    streakDays,
    practicedToday,
    totalSessions,
    totalMinutes,
    avgScore,
    trend,
    categoryStats,
    corrections,
  };
}
