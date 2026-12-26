import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import FadeContent from '@/components/FadeContent';
import ShinyText from '@/components/ShinyText';
import SpotlightCard from '@/components/SpotlightCard';
import CountUp from '@/components/CountUp';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { AppFooter } from '@/components/AppFooter';
import { BrandMark } from '@/components/BrandMark';
import { formatDuration } from '@/lib/storage';

export function SessionSummary({ session, loading, onBackToSetup, onGoHome, onNewSession }) {
  const report = session?.report;

  return (
    <div className="page-frame">
      <AmbientBackdrop color="#4ade80" intensity={0.6} opacity={0.34} />
      <div className="app ui-layer">
        <header className="topbar">
          <button type="button" className="ghost-back" onClick={onBackToSetup}>
            <ArrowLeft size={16} />
            <span>Menu Sesi</span>
          </button>
          <button type="button" className="brand brand-btn" onClick={onGoHome} title="Kembali ke Beranda">
            <BrandMark size={25} />
          </button>
        </header>

        <main className="summary-stage">
          <FadeContent trigger="mount" duration={0.35} className="summary-wrap">
            <SpotlightCard
              className="summary-card sp-surface"
              spotlightColor="#4ade80"
              intensity={0.14}
              borderGlow={0.5}
              spotlightSize={320}
            >
          <div className="summary-head">
            <div>
              <span className="res-tag">{session?.category || 'Sesi'}</span>
              <h2 className="summary-title">
                <ShinyText text="Kesimpulan Sesi" color="#b4b4bc" shineColor="#ffffff" speed={3.2} />
              </h2>
            </div>

            {!loading && report?.score > 0 && (
              <div className="score-ring">
                <span className="score-num">
                  <CountUp to={report.score} duration={1.1} trigger="load" />
                </span>
                <span className="score-label">Skor</span>
              </div>
            )}
          </div>

          <div className="summary-meta-row">
            <span>
              <Clock size={13} />
              {formatDuration(session?.durationSec || 0)}
            </span>
            <span>•</span>
            <span>{session?.turnsCount || 0} percakapan</span>
            <span>•</span>
            <span>{session?.level || 'Intermediate'}</span>
          </div>

          {loading ? (
            <div className="summary-loading">
              <Sparkles size={16} />
              <span>Menyusun kesimpulan percakapan…</span>
            </div>
          ) : (
            <>
              <p className="summary-text">{report?.summary}</p>

              <div className="summary-cols">
                {report?.strengths?.length > 0 && (
                  <div className="summary-box ok-box">
                    <span className="res-tag ok">Sudah Bagus</span>
                    <ul>
                      {report.strengths.map((item, i) => (
                        <li key={i}>
                          <CheckCircle2 size={13} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {report?.improvements?.length > 0 && (
                  <div className="summary-box">
                    <span className="res-tag">Fokus Berikutnya</span>
                    <ul>
                      {report.improvements.map((item, i) => (
                        <li key={i}>
                          <span>• {item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {report?.keyCorrections?.length > 0 && (
                <div className="summary-box">
                  <span className="res-tag">Koreksi Penting</span>
                  <div className="correction-pills">
                    {report.keyCorrections.map((line, i) => (
                      <p key={i} className="corr-line">{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

            <div className="summary-actions">
              <button type="button" className="ghost-pill" onClick={onBackToSetup}>
                Ganti Mentor
              </button>
              <button type="button" className="speak-btn" onClick={onNewSession}>
                <span>Latihan Lagi</span>
                <ArrowRight size={16} />
              </button>
            </div>
            </SpotlightCard>
          </FadeContent>
        </main>
        <AppFooter compact />
      </div>
    </div>
  );
}
