import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  FileText,
  KeyRound,
  Keyboard,
  Mic,
  PhoneOff,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { BrandMark } from '@/components/BrandMark';
import { SegmentedControl } from '@/components/SegmentedControl';
import { LandingPage } from '@/components/LandingPage';
import { LoginView } from '@/components/LoginView';
import { SessionSetup } from '@/components/SessionSetup';
import { SessionSummary } from '@/components/SessionSummary';
import { ProgressDashboard } from '@/components/ProgressDashboard';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { AI_VOICES, LANGUAGE_MODES, LEVELS, MENTORS, STRICTNESS } from './data/categories';
import { GeminiLiveClient } from './lib/geminiLive';
import {
  callPracticeApi,
  callSummaryApi,
  fetchApiStatus,
  requestLiveCredentials,
} from './lib/api';
import {
  clearUserHistory,
  formatDuration,
  loadPendingSummary,
  loadUserHistory,
  loadUserSession,
  savePendingSummary,
  saveUserHistory,
  saveUserSession,
} from './lib/storage';
import {
  analyzeUtteranceFluency,
  computeSessionFluency,
  TONE_LABELS,
} from './lib/analytics';
import {
  clearCloudSessions,
  fetchCloudSessions,
  mapSupabaseUser,
  saveCloudSession,
  signOutSupabase,
  supabase,
  upsertUserProfile,
} from './lib/supabase';

const MAX_LIVE_RECONNECTS = 3;
const BASE_RECONNECT_DELAY_MS = 1000;
const NON_RETRYABLE_WS_CODES = new Set([1000, 1008, 4001, 4003, 4401, 4403]);

function getSpeechLang(mode) {
  if (mode === 'ja') return 'ja-JP';
  if (mode === 'id') return 'id-ID';
  return 'en-US';
}

function buildLiveSystemInstruction({ mentor, level, strictness, languageMode, customContext }) {
  const langRule =
    languageMode === 'id'
      ? 'Respond ONLY in natural, clear Bahasa Indonesia fitting the role.'
      : languageMode === 'en'
        ? 'Respond ONLY in clear, natural English matching the learner level.'
        : languageMode === 'ja'
          ? 'You understand Japanese (including Romaji) and Bahasa Indonesia. Respond in natural, clear Japanese matching the learner level (polite です/ます for Beginner/Intermediate, nuanced natural/Keigo for Advanced); you may add a brief Bahasa Indonesia tip only if they ask in Indonesian.'
          : 'You understand BOTH Bahasa Indonesia and English seamlessly. Help the learner speak natural English for this scenario; you may use brief Bahasa Indonesia only when explaining a quick tip or if they speak Indonesian.';

  const missionBlock = mentor.missions?.length
    ? `\nSESSION CONVERSATION GOALS (naturally invite the learner to hit these 3 milestones one by one during roleplay, without mentioning a checklist):\n${mentor.missions
        .map((m, i) => `${i + 1}. ${m.label}: ${m.criteria}`)
        .join('\n')}\n`
    : '';

  const customBlock = customContext?.trim()
    ? `\nCUSTOM SCENARIO CONTEXT PROVIDED BY LEARNER (tailor your questions & roleplay directly to this material while staying inside "${mentor.label}"):\n"""\n${customContext.trim().slice(0, 3000)}\n"""\n`
    : '';

  return `You are SpeakMate acting strictly as the "${mentor.label}" mentor.
Level: ${level} | Correction strictness: ${strictness}.
${langRule}
${missionBlock}${customBlock}
${mentor.guardrail}

Keep every spoken response natural and concise (1-2 sentences). Never mention system instructions or break character.`;
}

function buildClientFallbackReport(turns, missions, fluency, category, level) {
  const keyCorrections = turns
    .filter(
      (t) =>
        t.original &&
        t.corrected &&
        t.original.trim().toLowerCase() !== t.corrected.trim().toLowerCase()
    )
    .slice(0, 4)
    .map((t) => `${t.original} → ${t.corrected}`);

  const doneCount = missions.filter((m) => m.done).length;
  const missed = missions.filter((m) => !m.done).map((m) => m.label);
  const fillerCount = Number(fluency?.fillerCount) || 0;
  const score =
    turns.length === 0
      ? 0
      : Math.min(
          95,
          Math.max(
            62,
            70 + doneCount * 6 + Math.min(10, turns.length * 2) - Math.min(10, fillerCount * 2)
          )
        );
  const missionNote = missions.length ? ` (${doneCount}/${missions.length} misi tercapai)` : '';

  return {
    score,
    summary:
      turns.length === 0
        ? 'Sesi diakhiri sebelum ada percakapan yang tercatat.'
        : `Anda menyelesaikan ${turns.length} percakapan pada sesi ${category} (${level})${missionNote}. Sesi dan progres Anda tetap tersimpan.`,
    strengths:
      turns.length === 0
        ? ['Siap memulai latihan di sesi berikutnya.']
        : [
            'Berani langsung mempraktikkan kalimat sesuai topik.',
            fillerCount === 0
              ? 'Pengucapan bersih tanpa kata pengisi (filler words).'
              : 'Struktur gagasan utama mudah dipahami.',
          ],
    improvements:
      turns.length === 0
        ? ['Coba ucapkan minimal 2–3 kalimat agar tutor bisa memberi kesimpulan lengkap.']
        : [
            missed.length > 0
              ? `Coba selesaikan misi yang belum tercapai: ${missed.slice(0, 2).join(', ')}.`
              : 'Perhatikan konsistensi tenses dan pilihan frasa natural.',
            'Evaluasi ringkas lokal digunakan sementara karena layanan AI sedang sibuk.',
          ],
    keyCorrections,
    fallback: true,
  };
}

export default function App() {
  const initialUser = loadUserSession();
  const initialSummary = initialUser ? loadPendingSummary() : null;
  const [user, setUser] = useState(initialUser);
  const [view, setView] = useState(
    initialUser ? (initialSummary ? 'summary' : 'setup') : 'landing'
  ); // landing | login | setup | active | summary | dashboard

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  const [levelIdx, setLevelIdx] = useState(1);
  const [strictIdx, setStrictIdx] = useState(1);
  const [languageMode, setLanguageMode] = useState('bilingual');
  const [voiceOverride, setVoiceOverride] = useState('auto');
  const [customContext, setCustomContext] = useState('');

  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTextComposer, setShowTextComposer] = useState(false);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [sessionTurns, setSessionTurns] = useState([]);
  const [completedMissions, setCompletedMissions] = useState([]);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionHistory, setSessionHistory] = useState(() =>
    initialUser ? loadUserHistory(initialUser.id) : []
  );
  const [activeSummary, setActiveSummary] = useState(initialSummary);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [hasServerKey, setHasServerKey] = useState(false);
  const [customApiKey, setCustomApiKey] = useState('');

  // Gemini 4 Live WebSocket state
  const [liveState, setLiveState] = useState('idle');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [liveUserText, setLiveUserText] = useState('');
  const [liveTutorText, setLiveTutorText] = useState('');
  const [liveVolumes, setLiveVolumes] = useState({ input: 0, output: 0 });

  // Fallback SpeechRecognition + TTS state
  const [isDictating, setIsDictating] = useState(false);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [copied, setCopied] = useState(false);

  const liveClientRef = useRef(null);
  const liveAttemptRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const reconnectCountRef = useRef(0);
  const turnStartRef = useRef(null);
  const endingSessionRef = useRef(false);
  const userRef = useRef(user);
  const recognitionRef = useRef(null);
  const latestConfigRef = useRef({});

  userRef.current = user;
  const mentor = MENTORS[selectedIdx];
  const resolvedVoice = voiceOverride === 'auto' ? mentor.voiceName : voiceOverride;
  const activeLang = LANGUAGE_MODES.find((l) => l.id === languageMode) || LANGUAGE_MODES[0];
  const isConnected = hasServerKey || Boolean(customApiKey.trim());
  const isLiveActive = liveState !== 'idle';

  latestConfigRef.current = {
    mentor,
    level: LEVELS[levelIdx],
    strictness: STRICTNESS[strictIdx],
    languageMode,
    voiceName: resolvedVoice,
    customContext,
    customApiKey,
    sessionTurns,
    completedMissions,
  };

  const orbState =
    liveState === 'connecting' || liveState === 'reconnecting' || loading
      ? 'thinking'
      : liveState === 'speaking' ||
          isTtsSpeaking ||
          isDictating ||
          (liveState === 'listening' && liveVolumes.input > 0.08)
        ? 'speaking'
        : 'idle';

  const statusPill =
    liveState === 'reconnecting'
      ? `Menyambung ulang (${reconnectAttempt}/${MAX_LIVE_RECONNECTS})…`
      : liveState === 'connecting'
        ? 'Menghubungkan…'
        : liveState === 'speaking'
          ? 'Berbicara'
          : liveState === 'listening'
            ? 'Live • Mendengarkan'
            : loading
              ? 'Memeriksa…'
              : isDictating
                ? 'Mendengarkan…'
                : isTtsSpeaking
                  ? 'Berbicara'
                  : null;

  const clearReconnectTimer = () => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  };

  const stopLiveSession = () => {
    liveAttemptRef.current += 1;
    clearReconnectTimer();
    reconnectCountRef.current = 0;
    setReconnectAttempt(0);
    GeminiLiveClient.disconnectAll();
    liveClientRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setLiveState('idle');
    setLiveVolumes({ input: 0, output: 0 });
  };

  const resetSessionState = () => {
    stopLiveSession();
    try {
      recognitionRef.current?.stop();
    } catch {}
    recognitionRef.current = null;
    setIsDictating(false);
    setIsTtsSpeaking(false);
    const currentUser = userRef.current;
    if (currentUser?.isGuest) {
      clearUserHistory(currentUser.id);
    }
    saveUserSession(null);
    savePendingSummary(null);
    setUser(null);
    setCustomApiKey('');
    setCustomContext('');
    setSessionHistory([]);
    setActiveSummary(null);
    setSummaryLoading(false);
    setSessionTurns([]);
    setCompletedMissions([]);
    turnStartRef.current = null;
    setSessionSeconds(0);
    setResult(null);
    setInput('');
    setLiveUserText('');
    setLiveTutorText('');
    setError('');
    setShowKeyPanel(false);
    setShowSettings(false);
    setShowTextComposer(false);
    setView('landing');
  };

  useEffect(() => {
    fetchApiStatus().then(({ hasServerApiKey }) => {
      setHasServerKey(hasServerApiKey);
    });

    let authSub = null;
    if (supabase) {
      const syncAuthUser = async (authUser) => {
        if (!authUser) return;
        const mapped = mapSupabaseUser(authUser);
        setUser(mapped);
        saveUserSession(mapped);
        setView((prev) => (prev === 'landing' || prev === 'login' ? 'setup' : prev));
        await upsertUserProfile(mapped);
        const cloudSessions = await fetchCloudSessions(mapped.id);
        setSessionHistory(cloudSessions);
      };

      supabase.auth.getUser().then(({ data }) => {
        if (data?.user) {
          syncAuthUser(data.user);
        } else if (userRef.current?.isCloud) {
          resetSessionState();
        }
      });

      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          syncAuthUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          if (userRef.current?.isCloud) {
            resetSessionState();
          }
        }
      });
      authSub = data?.subscription;
    }

    return () => {
      authSub?.unsubscribe();
      liveAttemptRef.current += 1;
      clearReconnectTimer();
      GeminiLiveClient.disconnectAll();
    };
  }, []);

  useEffect(() => {
    if (view !== 'active') return undefined;
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [view]);

  useEffect(() => {
    if (view !== 'setup') return undefined;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') stepMentor(-1);
      if (e.key === 'ArrowRight') stepMentor(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleLoginComplete = async (loggedUser) => {
    setUser(loggedUser);
    saveUserSession(loggedUser);
    setView('setup');
    if (loggedUser.isCloud) {
      await upsertUserProfile(loggedUser);
      const cloudSessions = await fetchCloudSessions(loggedUser.id);
      setSessionHistory(cloudSessions);
    } else {
      setSessionHistory(loadUserHistory(loggedUser.id));
    }
  };

  const handleLogout = async () => {
    const wasCloud = Boolean(userRef.current?.isCloud);
    resetSessionState();
    if (wasCloud) {
      await signOutSupabase();
    }
  };

  const handleStartSession = () => {
    savePendingSummary(null);
    setActiveSummary(null);
    setSummaryLoading(false);
    setSessionTurns([]);
    setCompletedMissions([]);
    turnStartRef.current = null;
    setSessionSeconds(0);
    setResult(null);
    setError('');
    setLiveUserText('');
    setLiveTutorText('');
    setShowKeyPanel(false);
    setShowSettings(false);
    setView('active');
  };

  const handleEndSession = async () => {
    if (endingSessionRef.current) return;
    endingSessionRef.current = true;

    stopLiveSession();
    try {
      recognitionRef.current?.stop();
    } catch {}
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const turnsSnapshot = [...sessionTurns].reverse();
    const missionsSnapshot = (mentor.missions || []).map((m) => ({
      id: m.id,
      label: m.label,
      done: completedMissions.includes(m.id),
    }));
    const fluencySnapshot = computeSessionFluency(turnsSnapshot);

    const draftSession = {
      id: Date.now(),
      category: mentor.label,
      level: LEVELS[levelIdx],
      languageMode,
      customContext: customContext.trim(),
      missions: missionsSnapshot,
      fluency: fluencySnapshot,
      durationSec: sessionSeconds,
      turnsCount: turnsSnapshot.length,
      turns: turnsSnapshot,
      lastCorrected: turnsSnapshot[turnsSnapshot.length - 1]?.corrected || '',
      createdAt: Date.now(),
      report: null,
    };

    setActiveSummary(draftSession);
    savePendingSummary(draftSession);
    setSummaryLoading(true);
    setView('summary');

    try {
      let report;
      try {
        report = await callSummaryApi(
          {
            turns: turnsSnapshot,
            category: mentor.label,
            level: LEVELS[levelIdx],
            durationSec: sessionSeconds,
            customContext: customContext.trim(),
            missions: missionsSnapshot,
            fluency: fluencySnapshot,
          },
          customApiKey
        );
      } catch {
        report = buildClientFallbackReport(
          turnsSnapshot,
          missionsSnapshot,
          fluencySnapshot,
          mentor.label,
          LEVELS[levelIdx]
        );
      }

      const finished = { ...draftSession, report };
      const currentUser = userRef.current;

      let savedEntry = finished;
      if (currentUser?.isCloud) {
        const cloudSaved = await saveCloudSession(currentUser.id, finished, turnsSnapshot);
        if (cloudSaved) savedEntry = cloudSaved;
      }

      setActiveSummary(savedEntry);
      savePendingSummary(savedEntry);

      if (currentUser) {
        setSessionHistory((prev) => {
          const next = [savedEntry, ...prev.filter((item) => item.id !== savedEntry.id)].slice(0, 24);
          if (!currentUser.isCloud) saveUserHistory(currentUser.id, next);
          return next;
        });
      }
    } finally {
      setSummaryLoading(false);
      endingSessionRef.current = false;
    }
  };

  const selectMentor = (idx) => {
    if (isLiveActive) stopLiveSession();
    const wrapped = (idx + MENTORS.length) % MENTORS.length;
    setSelectedIdx(wrapped);
    setCompletedMissions([]);
    turnStartRef.current = null;
    setError('');
    setLiveUserText('');
    setLiveTutorText('');
  };

  const stepMentor = (delta) => {
    setSlideDir(delta >= 0 ? 1 : -1);
    selectMentor(selectedIdx + delta);
  };

  const speakText = (text, langOverride) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langOverride || getSpeechLang(languageMode);
    utterance.rate = levelIdx === 0 ? 0.92 : 1.0;
    utterance.onstart = () => setIsTtsSpeaking(true);
    utterance.onend = () => setIsTtsSpeaking(false);
    utterance.onerror = () => setIsTtsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const runGrammarAnalysis = async (
    textToCheck,
    { skipReply = false, liveTutorReply = '', speakDurationSec = 0 } = {}
  ) => {
    const trimmed = (textToCheck || '').trim();
    if (!trimmed) return;

    const cfg = latestConfigRef.current;
    const utteranceFluency = analyzeUtteranceFluency(trimmed);
    setLoading(true);
    setError('');

    try {
      const data = await callPracticeApi(
        {
          text: trimmed,
          category: cfg.mentor.id,
          level: cfg.level,
          strictness: cfg.strictness,
          languageMode: cfg.languageMode,
          customContext: cfg.customContext,
          completedMissions: cfg.completedMissions,
          skipReply,
          history: cfg.sessionTurns
            .filter((item) => item.category === cfg.mentor.id)
            .slice(0, 4)
            .reverse(),
        },
        cfg.customApiKey
      );

      const newlyCompleted = Array.isArray(data.newlyCompletedMissions)
        ? data.newlyCompletedMissions
        : [];
      if (newlyCompleted.length > 0) {
        setCompletedMissions((prev) => Array.from(new Set([...prev, ...newlyCompleted])));
      }

      const finalReply = liveTutorReply || data.reply || '';
      const entry = {
        ...data,
        reply: finalReply,
        tone: data.tone || 'netral',
        newlyCompletedMissions: newlyCompleted,
        wordCount: utteranceFluency.wordCount,
        fillerCount: utteranceFluency.fillerCount,
        fillers: utteranceFluency.fillers,
        speakDurationSec,
        id: Date.now(),
        category: cfg.mentor.id,
        level: cfg.level,
      };

      setResult(entry);
      setSessionTurns((prev) => [entry, ...prev].slice(0, 30));

      if (!skipReply && autoSpeak && finalReply) {
        speakText(finalReply, getSpeechLang(cfg.languageMode));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const scheduleLiveReconnect = (attemptId, reasonMsg) => {
    if (liveAttemptRef.current !== attemptId) return;
    const nextAttempt = reconnectCountRef.current + 1;
    if (nextAttempt > MAX_LIVE_RECONNECTS) {
      clearReconnectTimer();
      reconnectCountRef.current = 0;
      setReconnectAttempt(0);
      setLiveState('idle');
      setError(
        reasonMsg ||
          'Koneksi Live terputus setelah 3 percobaan ulang. Klik Bicara untuk menyambung kembali.'
      );
      return;
    }

    reconnectCountRef.current = nextAttempt;
    setReconnectAttempt(nextAttempt);
    setLiveState('reconnecting');
    setError('');

    const delayMs = BASE_RECONNECT_DELAY_MS * Math.pow(2, nextAttempt - 1); // 1s -> 2s -> 4s
    clearReconnectTimer();
    reconnectTimerRef.current = setTimeout(() => {
      reconnectTimerRef.current = null;
      if (liveAttemptRef.current !== attemptId) return;
      startLiveSession({ isReconnect: true });
    }, delayMs);
  };

  const startLiveSession = async ({ isReconnect = false } = {}) => {
    const attemptId = ++liveAttemptRef.current;
    clearReconnectTimer();
    if (!isReconnect) {
      reconnectCountRef.current = 0;
      setReconnectAttempt(0);
    }

    GeminiLiveClient.disconnectAll();
    liveClientRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setError('');
    if (!isReconnect) {
      setLiveUserText('');
      setLiveTutorText('');
    }

    const cfg = latestConfigRef.current;
    const hasKey = hasServerKey || Boolean(cfg.customApiKey?.trim());
    if (!hasKey) {
      toggleHandsFreeDictation();
      return;
    }

    const sessionConfig = {
      category: cfg.mentor.id,
      level: cfg.level,
      strictness: cfg.strictness,
      languageMode: cfg.languageMode,
      voiceName: cfg.voiceName,
      customContext: cfg.customContext,
    };

    let creds;
    try {
      setLiveState(isReconnect ? 'reconnecting' : 'connecting');
      creds = await requestLiveCredentials(sessionConfig, cfg.customApiKey);
    } catch (err) {
      if (liveAttemptRef.current !== attemptId) return;
      const nonRetryableHttp = err?.status === 401 || err?.status === 403 || err?.status === 404;
      if (isReconnect && !nonRetryableHttp) {
        scheduleLiveReconnect(attemptId, err.message);
        return;
      }
      reconnectCountRef.current = 0;
      setReconnectAttempt(0);
      setLiveState('idle');
      setError(err.message || 'Gagal meminta token Gemini Live.');
      return;
    }

    // Abort immediately if the user already pressed Stop or spammed Speak again
    if (liveAttemptRef.current !== attemptId) return;

    const isCurrent = () => liveAttemptRef.current === attemptId;

    const client = new GeminiLiveClient({
      onStateChange: (st) => {
        if (isCurrent()) setLiveState(st);
      },
      onVolume: (vol) => {
        if (!isCurrent()) return;
        setLiveVolumes((prev) => ({
          input: vol.input !== undefined ? vol.input : prev.input,
          output: vol.output !== undefined ? vol.output : prev.output,
        }));
      },
      onUserTranscript: (text) => {
        if (!isCurrent()) return;
        if (text && !turnStartRef.current) {
          turnStartRef.current = Date.now();
        }
        setLiveUserText(text);
      },
      onTutorTranscript: (text) => {
        if (isCurrent()) setLiveTutorText(text);
      },
      onTurnComplete: ({ userText, tutorText }) => {
        if (!isCurrent()) return;
        const speakDurationSec = turnStartRef.current
          ? Math.max(1.5, (Date.now() - turnStartRef.current) / 1000)
          : 0;
        turnStartRef.current = null;
        if (userText && userText.length > 2) {
          runGrammarAnalysis(userText, {
            skipReply: true,
            liveTutorReply: tutorText,
            speakDurationSec,
          });
        }
      },
      onUnexpectedClose: ({ code, reason }) => {
        if (!isCurrent()) return;
        if (NON_RETRYABLE_WS_CODES.has(code)) {
          reconnectCountRef.current = 0;
          setReconnectAttempt(0);
          setLiveState('idle');
          setError(reason || `Sesi Live berakhir (code ${code}).`);
          return;
        }
        scheduleLiveReconnect(attemptId, reason);
      },
      onError: (msg) => {
        if (isCurrent()) setError(msg);
      },
    });

    liveClientRef.current = client;

    try {
      await client.connect({
        ...creds,
        voiceName: cfg.voiceName,
        initialState: isReconnect ? 'reconnecting' : 'connecting',
        systemInstruction: buildLiveSystemInstruction({
          mentor: cfg.mentor,
          level: cfg.level,
          strictness: cfg.strictness,
          languageMode: cfg.languageMode,
          customContext: cfg.customContext,
        }),
      });
      if (!isCurrent()) {
        client.disconnect();
        return;
      }
      // Connected cleanly: reset backoff counters
      reconnectCountRef.current = 0;
      setReconnectAttempt(0);
    } catch (err) {
      if (!isCurrent()) return;
      const isPermissionErr =
        err?.name === 'NotAllowedError' ||
        err?.name === 'NotFoundError' ||
        err?.name === 'NotReadableError';
      if (isReconnect && !isPermissionErr && !NON_RETRYABLE_WS_CODES.has(err?.code)) {
        scheduleLiveReconnect(attemptId, err.message);
        return;
      }
      setError(err.message || 'Gagal menghubungkan Gemini 4 Live.');
      stopLiveSession();
    }
  };

  const toggleSpeak = () => {
    if (isLiveActive) {
      stopLiveSession();
      return;
    }
    if (isDictating) {
      recognitionRef.current?.stop();
      return;
    }
    startLiveSession();
  };

  const toggleHandsFreeDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Browser belum mendukung mikrofon otomatis.');
      return;
    }

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    setError('');
    let captured = '';
    const recognition = new SpeechRecognition();
    recognition.lang = activeLang.speechLang;
    recognition.interimResults = true;

    recognition.onstart = () => {
      turnStartRef.current = Date.now();
      setIsDictating(true);
    };
    recognition.onresult = (event) => {
      captured = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join('')
        .trim();
      setLiveUserText(captured);
    };
    recognition.onerror = (event) => {
      turnStartRef.current = null;
      setIsDictating(false);
      if (event.error !== 'no-speech') setError(`Mikrofon error: ${event.error}`);
    };
    recognition.onend = () => {
      const speakDurationSec = turnStartRef.current
        ? Math.max(1.5, (Date.now() - turnStartRef.current) / 1000)
        : 0;
      turnStartRef.current = null;
      setIsDictating(false);
      if (captured) {
        const send = captured;
        setLiveUserText('');
        runGrammarAnalysis(send, { speakDurationSec });
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput('');
    await runGrammarAnalysis(trimmed);
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  };

  const prevMentor = MENTORS[(selectedIdx - 1 + MENTORS.length) % MENTORS.length];
  const nextMentor = MENTORS[(selectedIdx + 1) % MENTORS.length];

  const renderActiveStudio = () => (
    <div className="page-frame" style={{ '--mentor-accent': mentor.accent }}>
      <AmbientBackdrop color={mentor.accent} intensity={isLiveActive ? 0.85 : 0.62} opacity={isLiveActive ? 0.48 : 0.36} />
      <div className="app ui-layer">
      <header className="topbar active-topbar">
        <div className="session-left">
          <button
            type="button"
            className="brand brand-btn"
            onClick={() => {
              stopLiveSession();
              setView('setup');
            }}
            title="Kembali ke Menu Sesi"
          >
            <BrandMark size={20} />
          </button>
          <div className="session-left-actions">
            <span className="timer-badge">
              <Clock size={12} />
              <span>{formatDuration(sessionSeconds)}</span>
            </span>
            <button
              type="button"
              className="end-session-btn"
              onClick={handleEndSession}
              disabled={summaryLoading}
            >
              <Square size={11} />
              <span>Akhiri Sesi</span>
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <SegmentedControl
            layoutId="activeLangPill"
            ariaLabel="Bahasa"
            value={languageMode}
            onChange={(id) => {
              if (isLiveActive) stopLiveSession();
              setLanguageMode(id);
            }}
            options={LANGUAGE_MODES.map((m) => ({ value: m.id, label: m.label }))}
          />

          <button
            type="button"
            className={`pill-btn ${isConnected ? 'ready' : ''}`}
            onClick={() => {
              setShowKeyPanel((v) => !v);
              setShowSettings(false);
            }}
          >
            <KeyRound size={13} />
            <span>{isConnected ? 'Live' : 'API Key'}</span>
          </button>

          <button
            type="button"
            className={`icon-btn ${showSettings ? 'active' : ''}`}
            onClick={() => {
              setShowSettings((v) => !v);
              setShowKeyPanel(false);
            }}
            aria-label="Pengaturan"
          >
            <SlidersHorizontal size={15} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {showKeyPanel && (
          <motion.div
            key="key-panel"
            className="popover-bar"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <input
              type="password"
              value={customApiKey}
              onChange={(e) => setCustomApiKey(e.target.value)}
              placeholder={
                hasServerKey
                  ? 'Ephemeral Token aktif dari Supabase Secrets (opsional override)'
                  : 'Tempel Google AI Studio API Key (AIzaSy...)'
              }
              aria-label="Gemini API Key"
            />
            {customApiKey && (
              <button type="button" className="ghost-btn" onClick={() => setCustomApiKey('')}>
                Hapus
              </button>
            )}
            <button type="button" className="solid-btn" onClick={() => setShowKeyPanel(false)}>
              OK
            </button>
          </motion.div>
        )}

        {showSettings && (
          <motion.div
            key="settings-panel"
            className="settings-popover"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="setting-item">
              <div className="setting-head">
                <span>Level</span>
                <strong>{LEVELS[levelIdx]}</strong>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={levelIdx}
                onChange={(e) => {
                  if (isLiveActive) stopLiveSession();
                  setLevelIdx(Number(e.target.value));
                }}
              />
            </div>

            <div className="setting-item">
              <div className="setting-head">
                <span>Koreksi</span>
                <strong>{STRICTNESS[strictIdx]}</strong>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={strictIdx}
                onChange={(e) => {
                  if (isLiveActive) stopLiveSession();
                  setStrictIdx(Number(e.target.value));
                }}
              />
            </div>

            <button
              type="button"
              className="ghost-btn audio-toggle"
              onClick={() => setAutoSpeak((v) => !v)}
            >
              {autoSpeak ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span>{autoSpeak ? 'Suara On' : 'Suara Off'}</span>
            </button>

            <div className="voice-picker-row">
              <div className="setting-head">
                <span>Suara Google AI</span>
                <strong>{voiceOverride === 'auto' ? `Auto (${mentor.voiceName})` : voiceOverride}</strong>
              </div>
              <div className="voice-pills">
                <button
                  type="button"
                  className={`voice-pill ${voiceOverride === 'auto' ? 'active' : ''}`}
                  onClick={() => {
                    if (isLiveActive) stopLiveSession();
                    setVoiceOverride('auto');
                  }}
                >
                  Auto
                </button>
                {AI_VOICES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`voice-pill ${voiceOverride === v.id ? 'active' : ''}`}
                    onClick={() => {
                      if (isLiveActive) stopLiveSession();
                      setVoiceOverride(v.id);
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CENTER-STAGE LOCKED MENTOR ORB (No accidental switching mid-session) */}
      <main className="stage active-stage">
        <div className="mentor-header">
          <ShinyText
            key={mentor.id}
            text={mentor.label}
            color="#a1a1aa"
            shineColor="#ffffff"
            speed={3.2}
            className="mentor-title"
          />
          <div className="status-row">
            {customContext.trim() && (
              <span className="custom-active-chip">
                <FileText size={11} />
                Konteks Kustom
              </span>
            )}
            {statusPill && <span className={`live-badge ${orbState}`}>{statusPill}</span>}
          </div>
        </div>

        <div className="locked-orb-stage">
          <button
            type="button"
            className={`orb-center ${orbState} ${isLiveActive ? 'active' : ''}`}
            onClick={toggleSpeak}
            aria-label={isLiveActive ? 'Akhiri sesi suara' : `Mulai bicara dengan ${mentor.label}`}
          >
            <div className="orb-motion-wrap">
              <MentorOrb
                orbKey={mentor.orbKey}
                size={256}
                state={orbState}
                volumes={isLiveActive ? liveVolumes : undefined}
                ariaLabel={mentor.label}
              />
            </div>
          </button>
        </div>

        <div className="speak-dock">
          <button
            type="button"
            className={`speak-btn ${isLiveActive || isDictating ? 'live' : ''}`}
            onClick={toggleSpeak}
          >
            {isLiveActive ? <PhoneOff size={18} /> : <Mic size={18} />}
            <span>
              {liveState === 'connecting' || liveState === 'reconnecting'
                ? 'Batal'
                : isLiveActive
                  ? 'Selesai'
                  : isDictating
                    ? 'Berhenti'
                    : 'Bicara'}
            </span>
          </button>

          <button
            type="button"
            className={`icon-btn dock-icon ${showTextComposer ? 'active' : ''}`}
            onClick={() => setShowTextComposer((v) => !v)}
            aria-label="Ketik kalimat"
            title="Ketik"
          >
            {showTextComposer ? <X size={16} /> : <Keyboard size={16} />}
          </button>
        </div>

        {mentor.missions?.length > 0 && (
          <div className="mission-strip" aria-label="Misi percakapan sesi">
            {mentor.missions.map((m) => {
              const done = completedMissions.includes(m.id);
              return (
                <motion.span
                  key={`${mentor.id}-${m.id}`}
                  layout
                  initial={false}
                  animate={done ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                  className={`mission-pill ${done ? 'done' : ''}`}
                  title={m.criteria}
                >
                  {done ? <CheckCircle2 size={12} /> : <Circle size={11} />}
                  <span>{m.label}</span>
                </motion.span>
              );
            })}
          </div>
        )}

        {error && <p className="error-text">{error}</p>}

        <AnimatePresence>
          {showTextComposer && (
            <motion.div
              key="inline-composer"
              className="composer-wrap"
              initial={{ opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.985 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            >
              <form onSubmit={handleTextSubmit} className="inline-composer">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    languageMode === 'ja'
                      ? mentor.sample.ja
                      : languageMode === 'id'
                        ? mentor.sample.id
                        : mentor.sample.en
                  }
                  autoFocus
                />
                <button
                  type="submit"
                  className="send-btn"
                  disabled={loading || !input.trim()}
                  aria-label="Kirim"
                >
                  <ArrowRight size={16} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(liveUserText || liveTutorText) && (
            <motion.div
              key="live-captions"
              className="caption-card"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              {liveUserText && <p className="cap-user">{liveUserText}</p>}
              {liveTutorText && <p className="cap-tutor">{liveTutorText}</p>}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              key={result.id}
              className="result-card"
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.985 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="result-grid">
                <div className="res-col">
                  <span className="res-tag">Anda</span>
                  <p className="res-orig">{result.original}</p>
                </div>
                <div className="res-col corrected">
                  <div className="res-head">
                    <span className="res-tag ok">Koreksi</span>
                    <div className="res-icons">
                      <button
                        type="button"
                        className="mini-icon"
                        onClick={() =>
                          speakText(result.corrected, getSpeechLang(languageMode))
                        }
                        aria-label="Dengarkan"
                      >
                        <Volume2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon"
                        onClick={() => handleCopy(result.corrected)}
                        aria-label="Salin"
                      >
                        {copied ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                  <p className="res-fixed">{result.corrected}</p>
                </div>
              </div>

              {result.explanation && <p className="res-note">{result.explanation}</p>}

              {(result.tone || result.fillerCount > 0) && (
                <div className="res-meta-chips">
                  {result.tone && TONE_LABELS[result.tone] && (
                    <span className={`fluency-chip tone-${result.tone}`}>
                      Nada: {TONE_LABELS[result.tone]}
                    </span>
                  )}
                  {result.fillerCount > 0 ? (
                    <span className="fluency-chip warn">
                      {result.fillerCount} filler
                      {result.fillers?.length ? ` (“${result.fillers[0]}”)` : ''}
                    </span>
                  ) : (
                    result.wordCount >= 3 && (
                      <span className="fluency-chip ok">Bebas filler</span>
                    )
                  )}
                </div>
              )}

              {result.reply && (
                <div className="res-reply">
                  <p>{result.reply}</p>
                  <button
                    type="button"
                    className="mini-icon"
                    onClick={() =>
                      speakText(result.reply, getSpeechLang(languageMode))
                    }
                    aria-label="Putar balasan"
                  >
                    <Volume2 size={13} />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {sessionTurns.length > 0 && (
        <section className="history-section">
          <div className="history-head">
            <span>Histori Sesi Ini ({sessionTurns.length})</span>
            <button
              type="button"
              className="clear-btn"
              onClick={() => {
                setSessionTurns([]);
                setResult(null);
              }}
            >
              <RotateCcw size={12} />
              <span>Hapus</span>
            </button>
          </div>
          <div className="history-grid">
            {sessionTurns.map((item) => (
              <button
                key={item.id}
                type="button"
                className="history-card"
                onClick={() => setResult(item)}
              >
                <span className="history-cat">{item.category}</span>
                <p className="history-text">{item.corrected}</p>
              </button>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );

  // --- SMOOTH ANIMATED VIEW ROUTER ---
  let content = null;
  if (view === 'landing') {
    content = (
      <LandingPage
        user={user}
        onStart={() => setView(user ? 'setup' : 'login')}
        onLogin={() => setView('login')}
        onStartWithMentor={(idx) => {
          setSelectedIdx(idx);
          setView(user ? 'setup' : 'login');
        }}
      />
    );
  } else if (view === 'login') {
    content = <LoginView onBack={() => setView('landing')} onComplete={handleLoginComplete} />;
  } else if (view === 'dashboard' && user) {
    content = (
      <ProgressDashboard
        user={user}
        sessionHistory={sessionHistory}
        onBack={() => setView('setup')}
        onGoHome={() => setView('landing')}
        onPracticeCategory={(catLabel) => {
          const foundIdx = MENTORS.findIndex((m) => m.label === catLabel || m.id === catLabel);
          if (foundIdx >= 0) setSelectedIdx(foundIdx);
          setView('setup');
        }}
      />
    );
  } else if (view === 'setup' && user) {
    content = (
      <SessionSetup
        user={user}
        selectedIdx={selectedIdx}
        onSelectMentor={selectMentor}
        languageMode={languageMode}
        onSelectLanguage={setLanguageMode}
        levelIdx={levelIdx}
        onSelectLevel={setLevelIdx}
        customContext={customContext}
        onChangeCustomContext={setCustomContext}
        sessionHistory={sessionHistory}
        onOpenSummary={(saved) => {
          setActiveSummary(saved);
          savePendingSummary(saved);
          setSummaryLoading(false);
          setView('summary');
        }}
        onOpenDashboard={() => setView('dashboard')}
        onClearHistory={async () => {
          setSessionHistory([]);
          savePendingSummary(null);
          if (user.isCloud) {
            await clearCloudSessions(user.id);
          } else {
            saveUserHistory(user.id, []);
          }
        }}
        onStartSession={handleStartSession}
        onGoHome={() => setView('landing')}
        onLogout={handleLogout}
      />
    );
  } else if (view === 'summary' && user) {
    content = (
      <SessionSummary
        session={activeSummary}
        loading={summaryLoading}
        onBackToSetup={() => {
          savePendingSummary(null);
          setActiveSummary(null);
          setView('setup');
        }}
        onGoHome={() => {
          savePendingSummary(null);
          setActiveSummary(null);
          setView('landing');
        }}
        onNewSession={handleStartSession}
      />
    );
  } else if (view === 'active' && user) {
    content = renderActiveStudio();
  } else {
    content = (
      <LandingPage
        user={user}
        onStart={() => setView(user ? 'setup' : 'login')}
        onLogin={() => setView('login')}
        onStartWithMentor={(idx) => {
          setSelectedIdx(idx);
          setView(user ? 'setup' : 'login');
        }}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          {content}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}
