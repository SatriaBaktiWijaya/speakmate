import { ArrowUpRight, Heart } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { MENTORS } from '@/data/categories';

export function AppFooter({ compact = false, onStart, onSelectMentor }) {
  if (compact) {
    return (
      <footer className="compact-footer">
        <BrandMark size={20} />
        <span className="made-by">
          Made with <Heart size={12} className="love-heart" fill="currentColor" /> by{' '}
          <strong>Satria</strong>
        </span>
      </footer>
    );
  }

  return (
    <footer className="rich-footer">
      <div className="footer-glow-line" aria-hidden="true" />

      <div className="footer-inner">
        <div className="footer-grid">
          {/* Brand Column */}
          <div className="footer-brand-col">
            <a href="#top" className="footer-logo" aria-label="SpeakMate">
              <BrandMark size={30} showBadge />
            </a>
            <p className="footer-tagline">
              Studio latihan bicara &amp; koreksi grammar real-time.
            </p>
            <div className="footer-stack-badge">
              <span className="live-dot" />
              <span>Gemini 4 Live · Supabase Cloud</span>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="footer-col">
            <h4>Produk</h4>
            <a href="#fitur">Fitur</a>
            <a href="#mentor">6 Mentor</a>
            <a href="#alur">Cara Kerja</a>
            {onStart && (
              <button type="button" className="footer-link-btn" onClick={onStart}>
                Mulai Sesi
              </button>
            )}
          </div>

          {/* Mentors Column */}
          <div className="footer-col">
            <h4>Mentor</h4>
            {MENTORS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                className="footer-link-btn"
                onClick={() => onSelectMentor?.(idx)}
              >
                <span className="chip-dot" style={{ background: m.accent }} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* External Links Column */}
          <div className="footer-col">
            <h4>Tautan</h4>
            <a
              href="https://github.com/SatriaBaktiWijaya/speakmate"
              target="_blank"
              rel="noreferrer"
              className="footer-ext"
            >
              <span>GitHub</span>
              <ArrowUpRight size={12} />
            </a>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="footer-ext"
            >
              <span>Google AI Studio</span>
              <ArrowUpRight size={12} />
            </a>
            <a
              href="https://www.reactbits.dev/"
              target="_blank"
              rel="noreferrer"
              className="footer-ext"
            >
              <span>React Bits</span>
              <ArrowUpRight size={12} />
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span className="footer-copy">© {new Date().getFullYear()} SpeakMate. All rights reserved.</span>
          <span className="made-by">
            Made with <Heart size={13} className="love-heart" fill="currentColor" /> by{' '}
            <strong>Satria</strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
