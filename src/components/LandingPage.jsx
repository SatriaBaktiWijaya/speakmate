import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  LogIn,
  Mic,
  Orbit,
} from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { AppFooter } from '@/components/AppFooter';
import { BrandMark } from '@/components/BrandMark';
import SpotlightCard from '@/components/SpotlightCard';
import {
  BilingualBridgeVisual,
  CustomContextVisual,
  GrammarFixVisual,
  LiveVoiceVisual,
  SessionScoreVisual,
  StreakBankVisual,
  TopicGuardrailVisual,
} from '@/components/LandingVisuals';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { MENTORS } from '@/data/categories';

const MENTOR_MICRO = {
  'Grammar Corrector': {
    tag: 'Koreksi Kalimat',
    line: '“Yesterday I go” → “Yesterday I went.”',
  },
  'Job Interview': {
    tag: 'Simulasi HR',
    line: '“Tell me about your biggest challenge.”',
  },
  'Daily Chat': {
    tag: 'Obrolan Santai',
    line: '“Any fun plans for the weekend?”',
  },
  'Travel & Café': {
    tag: 'Roleplay Barista',
    line: '“Iced or hot latte today?”',
  },
  'Business Meeting': {
    tag: 'Rapat Tim',
    line: '“Let’s align on Friday’s deadline.”',
  },
  Presentation: {
    tag: 'Latihan Pitch',
    line: '“Give me your 10-second hook.”',
  },
};

const FLOW_STEPS = [
  { num: '01', icon: LogIn, title: 'Masuk', hint: 'Simpan histori sesi' },
  { num: '02', icon: Orbit, title: 'Pilih Orb', hint: '6 mentor spesifik' },
  { num: '03', icon: Mic, title: 'Bicara', hint: 'Suara real-time' },
  { num: '04', icon: Award, title: 'Skor', hint: 'Kesimpulan otomatis' },
];

export function LandingPage({ user, onStart, onLogin, onStartWithMentor }) {
  const [previewIdx, setPreviewIdx] = useState(0);
  const previewMentor = MENTORS[previewIdx];
  const micro = MENTOR_MICRO[previewMentor.id];

  return (
    <div className="landing-page" style={{ '--mentor-accent': previewMentor.accent }}>
      <AmbientBackdrop color={previewMentor.accent} intensity={0.78} opacity={0.46} />

      <div className="ui-layer">
        {/* Sticky Minimal Header */}
        <header className="landing-nav">
          <div className="landing-nav-inner">
            <a href="#top" className="brand brand-link" aria-label="SpeakMate">
              <BrandMark size={22} />
            </a>

            <nav className="nav-links" aria-label="Navigasi utama">
              <a href="#fitur">Fitur</a>
              <a href="#mentor">Mentor</a>
              <a href="#alur">Alur</a>
            </nav>

            <div className="landing-nav-actions">
              {user ? (
                <button type="button" className="solid-btn nav-cta" onClick={onStart}>
                  <span>Studio ({user.name})</span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <>
                  <button type="button" className="ghost-nav-btn" onClick={onLogin}>
                    Masuk
                  </button>
                  <button type="button" className="solid-btn nav-cta" onClick={onStart}>
                    <span>Mulai</span>
                    <ArrowRight size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero — Big Visual Orb, Minimal Copy */}
        <section id="top" className="lp-hero">
          <FadeContent trigger="mount" duration={0.4} className="lp-hero-orb">
            <button
              type="button"
              className="orb-center landing-hero-orb-btn"
              onClick={() => setPreviewIdx((i) => (i + 1) % MENTORS.length)}
              title="Klik untuk ganti preview orb"
            >
              <MentorOrb
                orbKey={previewMentor.orbKey}
                size={252}
                state="idle"
                ariaLabel={previewMentor.label}
              />
            </button>
            <span className="orb-caption">
              <span className="chip-dot" style={{ background: previewMentor.accent }} />
              {previewMentor.label}
            </span>
          </FadeContent>

          <FadeContent trigger="mount" delay={0.07} duration={0.4} className="lp-hero-copy">
            <h1 className="lp-h1">
              <ShinyText
                text="Bicara Langsung. Terkoreksi Instan."
                color="#a1a1aa"
                shineColor="#ffffff"
                speed={3.4}
              />
            </h1>
            <p className="lp-sub">6 mentor suara real-time dengan koreksi grammar otomatis.</p>

            <div className="landing-actions">
              <button type="button" className="speak-btn" onClick={onStart}>
                <span>{user ? 'Buka Studio' : 'Mulai Sesi'}</span>
                <ArrowRight size={17} />
              </button>
              <a href="#fitur" className="ghost-pill">
                Lihat Fitur
              </a>
            </div>
          </FadeContent>
        </section>

        {/* Visual-First Features Grid (Animated Dioramas + React Bits SpotlightCard) */}
        <section id="fitur" className="lp-section">
          <FadeContent trigger="scroll" duration={0.4} className="lp-section-head">
            <span className="lp-kicker">Fitur</span>
            <h2 className="lp-h2">Lihat cara kerjanya sekilas.</h2>
          </FadeContent>

          <div className="lp-visual-grid">
            <FadeContent trigger="scroll" duration={0.4} className="vis-card-wide">
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor={previewMentor.accent}
                intensity={0.14}
                borderGlow={0.55}
                spotlightSize={320}
              >
                <LiveVoiceVisual />
                <div className="vis-meta">
                  <h3>Suara Dua Arah</h3>
                  <p>Ngobrol langsung tanpa pencet kirim.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.05} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#4ade80"
                intensity={0.13}
                borderGlow={0.5}
              >
                <GrammarFixVisual />
                <div className="vis-meta">
                  <h3>Koreksi Otomatis</h3>
                  <p>Salah langsung dirapikan natural.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.1} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#c084fc"
                intensity={0.13}
                borderGlow={0.5}
              >
                <TopicGuardrailVisual />
                <div className="vis-meta">
                  <h3>Fokus Peran</h3>
                  <p>Bebas coding, matematika, &amp; topik luar.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.12} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#7dd3fc"
                intensity={0.13}
                borderGlow={0.5}
              >
                <BilingualBridgeVisual />
                <div className="vis-meta">
                  <h3>ID, EN &amp; JP</h3>
                  <p>Latihan Inggris, Indonesia, atau Jepang.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.16} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#34d399"
                intensity={0.13}
                borderGlow={0.5}
              >
                <SessionScoreVisual />
                <div className="vis-meta">
                  <h3>Kesimpulan Sesi</h3>
                  <p>Skor &amp; evaluasi otomatis di akhir.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.18} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#7dd3fc"
                intensity={0.13}
                borderGlow={0.5}
              >
                <CustomContextVisual />
                <div className="vis-meta">
                  <h3>Skenario Kustom</h3>
                  <p>Tempel lowongan atau poin slide sendiri.</p>
                </div>
              </SpotlightCard>
            </FadeContent>

            <FadeContent trigger="scroll" delay={0.22} duration={0.4}>
              <SpotlightCard
                className="vis-card sp-surface"
                spotlightColor="#fb923c"
                intensity={0.14}
                borderGlow={0.55}
              >
                <StreakBankVisual />
                <div className="vis-meta">
                  <h3>Streak &amp; Bank Koreksi</h3>
                  <p>Pantau tren skor &amp; latih ulang kesalahan.</p>
                </div>
              </SpotlightCard>
            </FadeContent>
          </div>
        </section>

        {/* Interactive 6-Mentor Orb Showcase */}
        <section id="mentor" className="lp-section">
          <FadeContent trigger="scroll" duration={0.4} className="lp-section-head">
            <span className="lp-kicker">6 Mentor</span>
            <h2 className="lp-h2">Tiap peran punya orb &amp; suara sendiri.</h2>
          </FadeContent>

          <FadeContent trigger="scroll" duration={0.4} className="mentor-showcase">
            <div className="mentor-list" role="tablist" aria-label="Daftar mentor">
              {MENTORS.map((m, idx) => {
                const active = idx === previewIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`mentor-row-btn ${active ? 'active' : ''}`}
                    onClick={() => setPreviewIdx(idx)}
                  >
                    {active && (
                      <motion.span
                        layoutId="landingMentorActive"
                        className="mentor-row-indicator"
                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="chip-dot" style={{ background: m.accent }} />
                    <span className="mentor-row-name">{m.label}</span>
                    <span className="mentor-row-voice">{m.voiceName}</span>
                  </button>
                );
              })}
            </div>

            <SpotlightCard
              className="mentor-preview-panel sp-surface"
              spotlightColor={previewMentor.accent}
              intensity={0.16}
              borderGlow={0.6}
              spotlightSize={320}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={previewMentor.id}
                  className="preview-panel-inner"
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div className="preview-orb-frame">
                    <MentorOrb
                      orbKey={previewMentor.orbKey}
                      size={208}
                      state="idle"
                      ariaLabel={previewMentor.label}
                    />
                  </div>

                  <div className="preview-info">
                    <span className="preview-badge" style={{ color: previewMentor.accent }}>
                      {micro.tag}
                    </span>
                    <h3>{previewMentor.label}</h3>
                    <p className="preview-example">{micro.line}</p>
                    <button
                      type="button"
                      className="solid-btn preview-try-btn"
                      onClick={() => onStartWithMentor(previewIdx)}
                    >
                      <span>Coba Sekarang</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </SpotlightCard>
          </FadeContent>
        </section>

        {/* Visual 4-Step Flow Strip */}
        <section id="alur" className="lp-section">
          <FadeContent trigger="scroll" duration={0.4} className="lp-section-head">
            <span className="lp-kicker">Alur</span>
            <h2 className="lp-h2">Empat langkah singkat.</h2>
          </FadeContent>

          <FadeContent trigger="scroll" duration={0.4} className="flow-strip">
            {FLOW_STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <SpotlightCard
                  key={st.num}
                  className="flow-node sp-surface"
                  spotlightColor="#ffffff"
                  intensity={0.11}
                  borderGlow={0.45}
                >
                  <div className="flow-icon-ring">
                    <Icon size={18} />
                  </div>
                  <span className="flow-num">{st.num}</span>
                  <h3>{st.title}</h3>
                  <p>{st.hint}</p>
                </SpotlightCard>
              );
            })}
          </FadeContent>
        </section>

        {/* Clean Closing CTA */}
        <section className="lp-cta-section">
          <FadeContent trigger="scroll" duration={0.4}>
            <SpotlightCard
              className="lp-cta-box sp-surface"
              spotlightColor={previewMentor.accent}
              intensity={0.16}
              borderGlow={0.55}
              spotlightSize={380}
              ambient={true}
            >
              <h2>Siap mulai latihan?</h2>
              <button type="button" className="speak-btn" onClick={onStart}>
                <span>{user ? 'Masuk Studio' : 'Mulai Sesi'}</span>
                <ArrowRight size={17} />
              </button>
            </SpotlightCard>
          </FadeContent>
        </section>

        <AppFooter onStart={onStart} onSelectMentor={onStartWithMentor} />
      </div>
    </div>
  );
}
