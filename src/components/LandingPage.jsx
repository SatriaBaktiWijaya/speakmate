import { ArrowRight } from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { MENTORS } from '@/data/categories';

export function LandingPage({ onStart, onLogin }) {
  return (
    <div className="app landing-shell">
      <header className="topbar">
        <span className="brand">SpeakMate</span>
        <button type="button" className="pill-btn" onClick={onLogin}>
          Masuk
        </button>
      </header>

      <main className="landing-hero">
        <FadeContent trigger="mount" duration={0.45} className="landing-orb-wrap">
          <div className="orb-center landing-orb">
            <MentorOrb orbKey="shdr-01" size={236} state="idle" ariaLabel="SpeakMate Orb" />
          </div>
        </FadeContent>

        <FadeContent trigger="mount" delay={0.08} duration={0.45} className="landing-copy">
          <h1 className="landing-title">
            <ShinyText
              text="Latihan Bicara. Langsung Terkoreksi."
              color="#a1a1aa"
              shineColor="#ffffff"
              speed={3.4}
            />
          </h1>
          <p className="landing-lead">
            Pilih mentor suara real-time untuk Grammar, Interview, Daily Chat, hingga Presentasi.
          </p>
        </FadeContent>

        <FadeContent trigger="mount" delay={0.14} duration={0.45} className="landing-actions">
          <button type="button" className="speak-btn" onClick={onStart}>
            <span>Mulai Sesi</span>
            <ArrowRight size={17} />
          </button>
          <button type="button" className="ghost-pill" onClick={onLogin}>
            Masuk Akun
          </button>
        </FadeContent>

        <FadeContent trigger="mount" delay={0.22} duration={0.45} className="mentor-strip">
          {MENTORS.map((m) => (
            <span key={m.id} className="mentor-chip">
              <span className="chip-dot" style={{ background: m.accent }} />
              {m.label}
            </span>
          ))}
        </FadeContent>
      </main>
    </div>
  );
}
