import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  LogOut,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { AppFooter } from '@/components/AppFooter';
import { BrandMark } from '@/components/BrandMark';
import { SegmentedControl } from '@/components/SegmentedControl';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { LANGUAGE_MODES, LEVELS, MENTORS } from '@/data/categories';
import { formatDuration } from '@/lib/storage';
import { computeStreak } from '@/lib/analytics';

const CONTEXT_PLACEHOLDERS = {
  'Job Interview':
    'Tempel deskripsi lowongan kerja (JD) atau posisi yang dilamar…\nContoh: Frontend Engineer (React, TypeScript, REST API) — fokus pengalaman problem solving & kerja tim.',
  Presentation:
    'Tempel poin slide atau pitch presentasi Anda…\nContoh: Pitch aplikasi SpeakMate — masalah latihan speaking, solusi AI real-time, target mahasiswa & pekerja.',
  'Business Meeting':
    'Tempel agenda rapat atau update proyek Anda…\nContoh: Weekly sprint sync — fitur login selesai, kendala integrasi payment, target rilis Jumat.',
  'Travel & Café':
    'Tulis skenario spesifik perjalanan Anda…\nContoh: Check-in hotel di Tokyo lebih awal dan minta rekomendasi ramen halal terdekat.',
  'Daily Chat':
    'Tulis topik obrolan yang ingin dibahas…\nContoh: Membahas film sci-fi favorit dan rencana liburan akhir pekan.',
  'Grammar Corrector':
    'Tulis konteks tulisan/percakapan Anda…\nContoh: Email formal ke klien luar negeri untuk menanyakan jadwal meeting.',
};

const CONTEXT_TEMPLATES = {
  'Job Interview':
    'Posisi: Junior Frontend Engineer (React & TypeScript). Tanggung jawab: membangun antarmuka responsif, integrasi REST/WebSocket API, dan kolaborasi dengan tim desain. Wawancara fokus pada pengalaman proyek, tantangan teknis, dan komunikasi.',
  Presentation:
    'Topik Pitch: SpeakMate — Studio latihan berbicara AI real-time. Poin utama: 1) Banyak orang paham teori tapi ragu bicara, 2) Koreksi grammar instan saat mengobrol, 3) Kesimpulan & skor progres otomatis.',
  'Business Meeting':
    'Agenda Sprint Review: Update modul autentikasi selesai 100%, integrasi API pihak ketiga tertunda 2 hari, butuh keputusan prioritas sebelum rilis Jumat.',
  'Travel & Café':
    'Skenario: Baru tiba di bandara Singapura, ingin membeli kopi dengan susu oat tanpa gula lalu menanyakan rute MRT tercepat ke hotel.',
  'Daily Chat':
    'Topik santai: Cerita rutinitas olahraga pagi, rekomendasi buku/film terbaru, dan rencana akhir pekan.',
  'Grammar Corrector':
    'Konteks: Menulis pesan profesional ke manajer internasional untuk melaporkan progres kerja mingguan.',
};

export function SessionSetup({
  user,
  selectedIdx,
  onSelectMentor,
  languageMode,
  onSelectLanguage,
  levelIdx,
  onSelectLevel,
  customContext,
  onChangeCustomContext,
  sessionHistory,
  onOpenSummary,
  onOpenDashboard,
  onClearHistory,
  onStartSession,
  onGoHome,
  onLogout,
}) {
  const [showContext, setShowContext] = useState(Boolean(customContext));
  const [slideDir, setSlideDir] = useState(1);
  const touchStartX = useRef(null);
  const fileInputRef = useRef(null);

  const mentor = MENTORS[selectedIdx];
  const prevMentor = MENTORS[(selectedIdx - 1 + MENTORS.length) % MENTORS.length];
  const nextMentor = MENTORS[(selectedIdx + 1) % MENTORS.length];
  const streak = useMemo(() => computeStreak(sessionHistory), [sessionHistory]);

  const step = (delta) => {
    setSlideDir(delta >= 0 ? 1 : -1);
    onSelectMentor((selectedIdx + delta + MENTORS.length) % MENTORS.length);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '').slice(0, 3000);
      onChangeCustomContext(content);
      setShowContext(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="page-frame" style={{ '--mentor-accent': mentor.accent }}>
      <AmbientBackdrop color={mentor.accent} intensity={0.68} opacity={0.38} />
      <div className="app ui-layer">
      <header className="topbar">
        <button type="button" className="brand brand-btn" onClick={onGoHome} title="Kembali ke Beranda">
          <BrandMark size={21} />
        </button>

        <div className="topbar-right">
          <button
            type="button"
            className={`streak-pill ${streak.current > 0 ? 'lit' : ''}`}
            onClick={onOpenDashboard}
            title="Lihat Dashboard Progres & Bank Koreksi"
          >
            <Flame size={13} />
            <span>{streak.current}</span>
          </button>

          <button type="button" className="pill-btn" onClick={onOpenDashboard}>
            <BarChart3 size={13} />
            <span>Progres</span>
          </button>

          <span className="user-pill">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="user-avatar-img" referrerPolicy="no-referrer" />
            ) : (
              <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
            )}
            <span className="user-name-text">{user.name}</span>
          </span>

          <button type="button" className="icon-btn" onClick={onLogout} title="Keluar" aria-label="Keluar">
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <main
        className="stage setup-stage"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="mentor-header">
          <ShinyText
            key={mentor.id}
            text={mentor.label}
            color="#a1a1aa"
            shineColor="#ffffff"
            speed={3.2}
            className="mentor-title"
          />
        </div>

        <div className="carousel-row">
          <button
            type="button"
            className="side-nav prev"
            onClick={() => step(-1)}
            aria-label={`Sebelumnya: ${prevMentor.label}`}
          >
            <ChevronLeft size={20} />
            <span className="side-label">{prevMentor.label}</span>
          </button>

          <div className="orb-center setup-orb" onClick={onStartSession} role="button" tabIndex={0}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mentor.orbKey}
                className="orb-motion-wrap"
                initial={{ opacity: 0, x: slideDir * 16, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -slideDir * 16, scale: 0.95 }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              >
                <MentorOrb orbKey={mentor.orbKey} size={244} state="idle" ariaLabel={mentor.label} />
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            className="side-nav next"
            onClick={() => step(1)}
            aria-label={`Berikutnya: ${nextMentor.label}`}
          >
            <span className="side-label">{nextMentor.label}</span>
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="slider-dots" role="tablist" aria-label="Pilih mentor">
          {MENTORS.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={idx === selectedIdx}
              aria-label={m.label}
              className={`dot ${idx === selectedIdx ? 'active' : ''}`}
              onClick={() => onSelectMentor(idx)}
            />
          ))}
        </div>

        {/* Simple Inline Session Setup Controls */}
        <div className="setup-controls">
          <SegmentedControl
            layoutId="setupLangPill"
            ariaLabel="Bahasa"
            value={languageMode}
            onChange={onSelectLanguage}
            options={LANGUAGE_MODES.map((m) => ({ value: m.id, label: m.label }))}
          />

          <SegmentedControl
            layoutId="setupLevelPill"
            ariaLabel="Level"
            value={levelIdx}
            onChange={onSelectLevel}
            options={LEVELS.map((lv, idx) => ({ value: idx, label: lv }))}
          />
        </div>

        {/* Optional Custom Context Toggle (Job Description / Presentation / Agenda) */}
        <div className="context-zone">
          <button
            type="button"
            className={`context-toggle-btn ${customContext.trim() ? 'filled' : ''}`}
            onClick={() => setShowContext((v) => !v)}
          >
            {showContext ? <X size={14} /> : customContext.trim() ? <FileText size={14} /> : <Plus size={14} />}
            <span>
              {customContext.trim()
                ? 'Konteks Kustom Aktif'
                : 'Tambah Konteks (Lowongan / Slide / Agenda)'}
            </span>
          </button>

          <AnimatePresence>
            {showContext && (
              <motion.div
                className="context-box"
                initial={{ opacity: 0, y: -6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.985 }}
                transition={{ duration: 0.19, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="context-box-head">
                  <span>Skenario Kustom · {mentor.label}</span>
                  <div className="context-actions">
                    <button
                      type="button"
                      className="mini-link-btn"
                      onClick={() => onChangeCustomContext(CONTEXT_TEMPLATES[mentor.id] || '')}
                    >
                      Pakai Contoh
                    </button>
                    <button
                      type="button"
                      className="mini-link-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={12} />
                      <span>File .txt</span>
                    </button>
                    {customContext && (
                      <button
                        type="button"
                        className="mini-link-btn muted"
                        onClick={() => onChangeCustomContext('')}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.text"
                    onChange={handleFileUpload}
                    hidden
                  />
                </div>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={customContext}
                  onChange={(e) => onChangeCustomContext(e.target.value)}
                  placeholder={CONTEXT_PLACEHOLDERS[mentor.id] || 'Tempel konteks latihan Anda…'}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button type="button" className="speak-btn start-session-btn" onClick={onStartSession}>
          <span>Mulai Sesi</span>
          <ArrowRight size={17} />
        </button>
      </main>

      {sessionHistory.length > 0 && (
        <FadeContent trigger="mount" duration={0.3} className="history-section">
          <div className="history-head">
            <span>Histori Sesi ({sessionHistory.length})</span>
            <button type="button" className="clear-btn" onClick={onClearHistory}>
              <Trash2 size={12} />
              <span>Hapus</span>
            </button>
          </div>
          <div className="history-grid">
            {sessionHistory.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                className="history-card session-summary-card"
                onClick={() => onOpenSummary(s)}
              >
                <div className="session-card-top">
                  <span className="history-cat">
                    {s.category}
                    {s.customContext ? ' · Kustom' : ''}
                  </span>
                  <span className="session-dur">
                    {s.report?.score ? `${s.report.score} · ` : ''}
                    <Clock size={11} />
                    {formatDuration(s.durationSec || 0)}
                  </span>
                </div>
                <p className="history-text">
                  {s.report?.summary || s.lastCorrected || `${s.turnsCount || 0} percakapan • ${s.level}`}
                </p>
              </button>
            ))}
          </div>
        </FadeContent>
      )}
      <AppFooter compact />
      </div>
    </div>
  );
}
