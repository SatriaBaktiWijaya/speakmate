import { useState } from 'react';
import {
  ArrowRight,
  AudioWaveform,
  CheckCircle2,
  ClipboardCheck,
  Languages,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { MentorOrb } from '@/components/MentorOrb';
import ShinyText from '@/components/ShinyText';
import FadeContent from '@/components/FadeContent';
import { AI_VOICES, MENTORS } from '@/data/categories';

const MENTOR_DETAILS = {
  'Grammar Corrector': {
    badge: 'Khusus Koreksi Kalimat',
    desc: 'Fokus memoles tata bahasa, tenses, dan struktur kalimat agar terdengar natural tanpa melantur ke topik lain.',
    example: '“Yesterday I go to office” → “Yesterday I went to the office.”',
  },
  'Job Interview': {
    badge: 'Mode HR & Hiring Manager',
    desc: 'Simulasi wawancara kerja nyata dengan pertanyaan lanjutan tajam soal pengalaman, kekuatan, dan studi kasus kerja.',
    example: '“Tell me about a tough challenge you solved in your last project.”',
  },
  'Daily Chat': {
    badge: 'Obrolan Santai Sehari-hari',
    desc: 'Latihan ngobrol kasual soal hobi, rutinitas, film, hingga rencana akhir pekan dengan ritme percakapan alami.',
    example: '“How has your week been? Any fun plans for the weekend?”',
  },
  'Travel & Café': {
    badge: 'Roleplay Barista & Wisata',
    desc: 'Berperan sebagai barista, resepsionis hotel, atau pemandu lokal untuk latihan memesan makanan dan menanyakan arah.',
    example: '“Welcome in! Would you like your latte hot or iced today?”',
  },
  'Business Meeting': {
    badge: 'Rapat & Update Tim',
    desc: 'Latihan komunikasi profesional untuk menyampaikan progres proyek, tenggat waktu, hambatan, dan keputusan tim.',
    example: '“Let’s align on the launch blockers before Friday’s review.”',
  },
  Presentation: {
    badge: 'Pitch & Public Speaking',
    desc: 'Melatih kalimat pembuka yang kuat, kejelasan pesan utama, hingga menjawab pertanyaan audiens secara tenang.',
    example: '“Strong hook—now summarize the core value in one crisp sentence.”',
  },
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Masuk & Pilih Mentor',
    body: 'Login singkat agar histori sesi tersimpan per akun, lalu geser slider untuk memilih satu dari 6 mentor berkarakter unik.',
  },
  {
    num: '02',
    title: 'Atur Bahasa, Level & Suara',
    body: 'Pilih mode ID + EN, English, atau Indonesia, atur level Beginner–Advanced, serta karakter suara Google AI favorit Anda.',
  },
  {
    num: '03',
    title: 'Ngobrol Langsung ke Orb',
    body: 'Klik Orb untuk membuka suara dua arah real-time via Gemini 4 Live—tanpa menekan tombol balas, bahkan bisa disela kapan saja.',
  },
  {
    num: '04',
    title: 'Akhiri Sesi & Baca Kesimpulan',
    body: 'Klik Akhiri Sesi untuk mendapatkan skor latihan, ringkasan progres, poin kuat, dan daftar koreksi penting yang tersimpan otomatis.',
  },
];

export function LandingPage({ user, onStart, onLogin, onStartWithMentor }) {
  const [previewIdx, setPreviewIdx] = useState(0);
  const previewMentor = MENTORS[previewIdx];
  const detail = MENTOR_DETAILS[previewMentor.id];

  return (
    <div className="landing-page" style={{ '--mentor-accent': previewMentor.accent }}>
      {/* Sticky Minimal Header */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <a href="#top" className="brand brand-link">SpeakMate</a>

          <nav className="nav-links" aria-label="Navigasi utama">
            <a href="#fitur">Fitur</a>
            <a href="#mentor">Mentor</a>
            <a href="#cara-kerja">Cara Kerja</a>
          </nav>

          <div className="landing-nav-actions">
            {user ? (
              <button type="button" className="solid-btn nav-cta" onClick={onStart}>
                <span>Buka Studio ({user.name})</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <button type="button" className="ghost-nav-btn" onClick={onLogin}>
                  Masuk
                </button>
                <button type="button" className="solid-btn nav-cta" onClick={onStart}>
                  <span>Mulai Sesi</span>
                  <ArrowRight size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="lp-hero">
        <FadeContent trigger="mount" duration={0.45} className="lp-hero-orb">
          <button
            type="button"
            className="orb-center landing-hero-orb-btn"
            onClick={() => setPreviewIdx((i) => (i + 1) % MENTORS.length)}
            title="Klik untuk melihat orb mentor berikutnya"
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
            {previewMentor.label} · klik orb untuk ganti preview
          </span>
        </FadeContent>

        <FadeContent trigger="mount" delay={0.08} duration={0.45} className="lp-hero-copy">
          <span className="lp-kicker">Gemini 4 Live · Real-Time Voice Studio</span>
          <h1 className="lp-h1">
            <ShinyText
              text="Latihan Bicara Real-Time. Langsung Terkoreksi."
              color="#a1a1aa"
              shineColor="#ffffff"
              speed={3.4}
            />
          </h1>
          <p className="lp-sub">
            Berbicara langsung dengan 6 mentor AI bersuara alami, koreksi grammar otomatis di setiap
            giliran, pembatasan topik ketat agar latihan tetap fokus, dan kesimpulan sesi di akhir percakapan.
          </p>

          <div className="landing-actions">
            <button type="button" className="speak-btn" onClick={onStart}>
              <span>{user ? 'Lanjut ke Studio' : 'Mulai Sesi Gratis'}</span>
              <ArrowRight size={17} />
            </button>
            <a href="#cara-kerja" className="ghost-pill link-pill">
              Cara Kerja
            </a>
          </div>
        </FadeContent>
      </section>

      {/* Features Section */}
      <section id="fitur" className="lp-section">
        <FadeContent trigger="scroll" duration={0.45} className="lp-section-head">
          <span className="lp-kicker">Fitur Utama</span>
          <h2 className="lp-h2">Dirancang agar fokus bicara, bukan bingung menu.</h2>
        </FadeContent>

        <div className="lp-features-layout">
          {/* Flagship Wide Feature */}
          <FadeContent trigger="scroll" duration={0.45} className="lp-feature-card lp-feature-wide">
            <div className="feat-icon">
              <AudioWaveform size={20} />
            </div>
            <div className="feat-body">
              <h3>Suara Dua Arah Real-Time (Gemini 4 Live)</h3>
              <p>
                Cukup klik Orb dan langsung berbicara. Koneksi WebSocket dua arah membuat mentor langsung
                membalas tanpa menekan tombol kirim, mendukung sela percakapan (*barge-in*), dan menyediakan
                6 pilihan suara bawaan Google ({AI_VOICES.map((v) => v.label).join(', ')}).
              </p>
            </div>
          </FadeContent>

          <FadeContent trigger="scroll" delay={0.06} duration={0.45} className="lp-feature-card">
            <div className="feat-icon">
              <Sparkles size={19} />
            </div>
            <h3>Grammar Corrector Otomatis</h3>
            <p>
              Setiap kalimat yang Anda ucapkan langsung dibandingkan dengan versi koreksi yang lebih
              natural disertai penjelasan singkat berbahasa Indonesia dan tombol pelafalan audio.
            </p>
          </FadeContent>

          <FadeContent trigger="scroll" delay={0.12} duration={0.45} className="lp-feature-card">
            <div className="feat-icon">
              <ShieldCheck size={19} />
            </div>
            <h3>Pembatasan Topik Ketat</h3>
            <p>
              Setiap mentor terkunci pada perannya. Mode Job Interview tetap menjadi interviewer, Daily Chat
              tetap santai, dan tidak akan keluar jalur membuat kodingan atau mengerjakan soal matematika.
            </p>
          </FadeContent>

          <FadeContent trigger="scroll" delay={0.16} duration={0.45} className="lp-feature-card">
            <div className="feat-icon">
              <Languages size={19} />
            </div>
            <h3>Bisa Bahasa Indonesia &amp; Bilingual</h3>
            <p>
              Tersedia mode ID + EN (campur), Full English, maupun Full Bahasa Indonesia—cocok untuk
              pemula yang masih sering mencampur kosakata maupun persiapan wawancara profesional.
            </p>
          </FadeContent>

          <FadeContent trigger="scroll" delay={0.2} duration={0.45} className="lp-feature-card">
            <div className="feat-icon">
              <ClipboardCheck size={19} />
            </div>
            <h3>Kesimpulan &amp; Histori Sesi</h3>
            <p>
              Saat sesi diakhiri, AI otomatis menyusun skor, ringkasan performa, kekuatan, fokus perbaikan
              berikutnya, dan koreksi terpenting yang tersimpan rapi di akun Anda.
            </p>
          </FadeContent>
        </div>
      </section>

      {/* Interactive 6-Mentor Showcase */}
      <section id="mentor" className="lp-section">
        <FadeContent trigger="scroll" duration={0.45} className="lp-section-head">
          <span className="lp-kicker">6 Mentor &amp; Orb Unik</span>
          <h2 className="lp-h2">Satu peran spesifik untuk setiap skenario latihan.</h2>
        </FadeContent>

        <FadeContent trigger="scroll" duration={0.45} className="mentor-showcase">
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
                  <span className="chip-dot" style={{ background: m.accent }} />
                  <span className="mentor-row-name">{m.label}</span>
                  <span className="mentor-row-voice">{m.voiceName}</span>
                </button>
              );
            })}
          </div>

          <div className="mentor-preview-panel">
            <div className="preview-orb-frame">
              <MentorOrb
                orbKey={previewMentor.orbKey}
                size={196}
                state="idle"
                ariaLabel={previewMentor.label}
              />
            </div>

            <div className="preview-info">
              <span className="preview-badge" style={{ color: previewMentor.accent }}>
                {detail.badge}
              </span>
              <h3>{previewMentor.label}</h3>
              <p className="preview-desc">{detail.desc}</p>
              <p className="preview-example">{detail.example}</p>
              <button
                type="button"
                className="solid-btn preview-try-btn"
                onClick={() => onStartWithMentor(previewIdx)}
              >
                <span>Latihan dengan {previewMentor.label}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </FadeContent>
      </section>

      {/* How It Works */}
      <section id="cara-kerja" className="lp-section">
        <FadeContent trigger="scroll" duration={0.45} className="lp-section-head">
          <span className="lp-kicker">Cara Kerja</span>
          <h2 className="lp-h2">Dari masuk hingga kesimpulan sesi dalam empat langkah.</h2>
        </FadeContent>

        <div className="steps-grid">
          {WORKFLOW_STEPS.map((st, idx) => (
            <FadeContent
              key={st.num}
              trigger="scroll"
              delay={idx * 0.06}
              duration={0.45}
              className="step-card"
            >
              <span className="step-num">{st.num}</span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </FadeContent>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="lp-cta-section">
        <FadeContent trigger="scroll" duration={0.45} className="lp-cta-box">
          <div className="cta-points">
            <span><CheckCircle2 size={14} /> Mode Demo siap coba langsung</span>
            <span><CheckCircle2 size={14} /> Mendukung API Key Google AI Studio</span>
            <span><CheckCircle2 size={14} /> Histori tersimpan per sesi login</span>
          </div>
          <h2>Siap melatih kefasihan bicara hari ini?</h2>
          <button type="button" className="speak-btn" onClick={onStart}>
            <span>{user ? 'Masuk ke Studio Latihan' : 'Mulai Sesi Sekarang'}</span>
            <ArrowRight size={17} />
          </button>
        </FadeContent>
      </section>

      <footer className="lp-footer">
        <span>SpeakMate · Powered by Gemini 4 Live &amp; 3.5 Flash Lite</span>
        <a
          href="https://github.com/SatriaBaktiWijaya/speakmate"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
      </footer>
    </div>
  );
}
