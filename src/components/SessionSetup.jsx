import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, LogOut, Trash2 } from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { LANGUAGE_MODES, LEVELS, MENTORS } from '@/data/categories';
import { formatDuration } from '@/lib/storage';

export function SessionSetup({
  user,
  selectedIdx,
  onSelectMentor,
  languageMode,
  onSelectLanguage,
  levelIdx,
  onSelectLevel,
  sessionHistory,
  onOpenSummary,
  onClearHistory,
  onStartSession,
  onGoHome,
  onLogout,
}) {
  const touchStartX = useRef(null);
  const mentor = MENTORS[selectedIdx];
  const prevMentor = MENTORS[(selectedIdx - 1 + MENTORS.length) % MENTORS.length];
  const nextMentor = MENTORS[(selectedIdx + 1) % MENTORS.length];

  const step = (delta) => onSelectMentor((selectedIdx + delta + MENTORS.length) % MENTORS.length);

  return (
    <div className="app" style={{ '--mentor-accent': mentor.accent }}>
      <header className="topbar">
        <button type="button" className="brand brand-btn" onClick={onGoHome} title="Kembali ke Beranda">
          SpeakMate
        </button>

        <div className="topbar-right">
          <button type="button" className="ghost-nav-btn" onClick={onGoHome}>
            Beranda
          </button>
          <span className="user-pill">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="user-avatar-img" referrerPolicy="no-referrer" />
            ) : (
              <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
            )}
            <span>{user.name}</span>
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
            <MentorOrb orbKey={mentor.orbKey} size={244} state="idle" ariaLabel={mentor.label} />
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
          <div className="lang-switch" role="group" aria-label="Bahasa">
            {LANGUAGE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`lang-btn ${languageMode === m.id ? 'active' : ''}`}
                onClick={() => onSelectLanguage(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="lang-switch" role="group" aria-label="Level">
            {LEVELS.map((lv, idx) => (
              <button
                key={lv}
                type="button"
                className={`lang-btn ${levelIdx === idx ? 'active' : ''}`}
                onClick={() => onSelectLevel(idx)}
              >
                {lv}
              </button>
            ))}
          </div>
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
                  <span className="history-cat">{s.category}</span>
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
    </div>
  );
}
