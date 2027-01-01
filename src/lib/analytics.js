const FILLER_REGEX =
  /\b(um+|uh+|erm+|hmm+|eh+|emm+|eee+|you know|i mean|sort of|kind of|basically|literally|kayak|anu|apa ya|gitu loh)\b/gi;

const JP_FILLER_REGEX =
  /(?:えー+と|えっと|あのー+|まあ|なんか)|\b(eeto|etto|ano+|maa)\b/gi;

const CJK_CHAR_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9faf]/g;

export const TONE_LABELS = {
  percaya_diri: 'Percaya Diri',
  netral: 'Stabil',
  ragu: 'Perlu Yakin',
};

export function countWords(text = '') {
  const cleaned = String(text || '').trim();
  if (!cleaned) return 0;
  const cjkMatches = cleaned.match(CJK_CHAR_REGEX);
  if (cjkMatches && cjkMatches.length > 0) {
    const nonCjk = cleaned.replace(CJK_CHAR_REGEX, ' ').trim();
    const nonCjkWords = nonCjk ? nonCjk.split(/\s+/).filter(Boolean).length : 0;
    return nonCjkWords + Math.max(1, Math.round(cjkMatches.length / 2.5));
  }
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function analyzeUtteranceFluency(text = '') {
  const cleaned = String(text || '').trim();
  const wordCount = countWords(cleaned);
  if (!cleaned) return { wordCount: 0, fillerCount: 0, fillers: [] };

  const matches = [];
  let match;
  FILLER_REGEX.lastIndex = 0;
  while ((match = FILLER_REGEX.exec(cleaned)) !== null) {
    matches.push(match[0].toLowerCase());
  }
  JP_FILLER_REGEX.lastIndex = 0;
  while ((match = JP_FILLER_REGEX.exec(cleaned)) !== null) {
    matches.push(match[0].toLowerCase());
  }

  return {
    wordCount,
    fillerCount: matches.length,
    fillers: matches,
  };
}

export function classifyPace(wpm) {
  if (!wpm || wpm <= 0) return null;
  if (wpm < 95) return 'Santai';
  if (wpm <= 160) return 'Ideal';
  return 'Cepat';
}

export function computeSessionFluency(turns = []) {
  if (!Array.isArray(turns) || turns.length === 0) {
    return {
      wordCount: 0,
      wpm: 0,
      paceLabel: null,
      fillerCount: 0,
      topFillers: [],
      tone: 'netral',
      toneLabel: TONE_LABELS.netral,
    };
  }

  let wordCount = 0;
  let spokenWords = 0;
  let spokenSeconds = 0;
  let fillerCount = 0;
  const fillerFreq = new Map();
  const toneFreq = new Map();

  for (const t of turns) {
    const utt = analyzeUtteranceFluency(t.original || '');
    wordCount += utt.wordCount;
    fillerCount += utt.fillerCount;
    for (const f of utt.fillers) {
      fillerFreq.set(f, (fillerFreq.get(f) || 0) + 1);
    }

    const dur = Number(t.speakDurationSec) || 0;
    if (dur > 0 && utt.wordCount >= 2) {
      spokenWords += utt.wordCount;
      spokenSeconds += dur;
    }

    const tone = t.tone && TONE_LABELS[t.tone] ? t.tone : 'netral';
    toneFreq.set(tone, (toneFreq.get(tone) || 0) + 1);
  }

  const rawWpm = spokenSeconds >= 1.5 ? Math.round((spokenWords / spokenSeconds) * 60) : 0;
  const wpm = rawWpm > 0 ? Math.max(40, Math.min(240, rawWpm)) : 0;

  const topFillers = Array.from(fillerFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word, count]) => ({ word, count }));

  let dominantTone = 'netral';
  let bestCount = -1;
  for (const [k, v] of toneFreq.entries()) {
    if (v > bestCount) {
      bestCount = v;
      dominantTone = k;
    }
  }

  return {
    wordCount,
    wpm,
    paceLabel: classifyPace(wpm),
    fillerCount,
    topFillers,
    tone: dominantTone,
    toneLabel: TONE_LABELS[dominantTone] || TONE_LABELS.netral,
  };
}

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

  // Fluency & Smart Roleplay Mission rollups
  const wpmSessions = sessions.filter((s) => Number(s.fluency?.wpm) > 0);
  const avgWpm = wpmSessions.length
    ? Math.round(wpmSessions.reduce((acc, s) => acc + Number(s.fluency.wpm), 0) / wpmSessions.length)
    : 0;

  let totalFillers = 0;
  let fillerTrackedSessions = 0;
  let missionsCompleted = 0;
  let missionsTotal = 0;

  for (const s of sessions) {
    if (s.fluency && typeof s.fluency.fillerCount === 'number') {
      totalFillers += s.fluency.fillerCount;
      fillerTrackedSessions += 1;
    }
    if (Array.isArray(s.missions) && s.missions.length > 0) {
      missionsTotal += s.missions.length;
      missionsCompleted += s.missions.filter((m) => m.done).length;
    }
  }

  const avgFillers = fillerTrackedSessions
    ? Number((totalFillers / fillerTrackedSessions).toFixed(1))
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
    avgWpm,
    avgFillers,
    missionsCompleted,
    missionsTotal,
    trend,
    categoryStats,
    corrections,
  };
}
