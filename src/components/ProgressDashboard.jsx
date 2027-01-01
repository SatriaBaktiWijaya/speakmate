import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookMarked,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Gauge,
  MessageSquare,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import FadeContent from '@/components/FadeContent';
import ShinyText from '@/components/ShinyText';
import SpotlightCard from '@/components/SpotlightCard';
import CountUp from '@/components/CountUp';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { BrandMark } from '@/components/BrandMark';
import { computeDashboardMetrics } from '@/lib/analytics';
import { MENTORS } from '@/data/categories';

function ScoreTrendChart({ trend }) {
  if (!trend.length) {
    return (
      <div className="chart-empty">
        Belum ada skor tercatat. Selesaikan 1 sesi untuk melihat tren nilai Anda.
      </div>
    );
  }

  const width = 460;
  const height = 140;
  const padX = 22;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = trend.map((pt, i) => {
    const x = trend.length === 1 ? width / 2 : padX + (i / (trend.length - 1)) * innerW;
    const y = padY + (1 - Math.min(100, Math.max(0, pt.score)) / 100) * innerH;
    return { ...pt, x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  return (
    <div className="trend-chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="trend-svg" role="img" aria-label="Grafik tren skor">
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {[25, 50, 75, 100].map((v) => {
          const y = padY + (1 - v / 100) * innerH;
          return (
            <line
              key={v}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 4"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill="url(#scoreAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {points.map((p) => (
          <g key={p.id}>
            <circle cx={p.x} cy={p.y} r="4" fill="#050507" stroke="#4ade80" strokeWidth="2" />
            <title>{`${p.category} (${p.date}): ${p.score}`}</title>
          </g>
        ))}
      </svg>
      <div className="trend-axis">
        <span>{trend[0]?.date}</span>
        <span>Terbaru: {trend[trend.length - 1]?.score}</span>
      </div>
    </div>
  );
}

export function ProgressDashboard({
  user,
  sessionHistory,
  onBack,
  onGoHome,
  onPracticeCategory,
}) {
  const [filterCat, setFilterCat] = useState('Semua');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const metrics = useMemo(() => computeDashboardMetrics(sessionHistory), [sessionHistory]);

  const filteredCorrections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return metrics.corrections.filter((item) => {
      if (filterCat !== 'Semua' && item.category !== filterCat) return false;
      if (!q) return true;
      return (
        item.original.toLowerCase().includes(q) ||
        item.corrected.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [metrics.corrections, filterCat, query]);

  const speak = (text) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u3040-\u30ff\u4e00-\u9faf]/.test(text) ? 'ja-JP' : 'en-US';
    window.speechSynthesis.speak(u);
  };

  const copyText = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1300);
    } catch {}
  };

  return (
    <div className="page-frame">
      <AmbientBackdrop color="#4ade80" intensity={0.55} opacity={0.32} />
      <div className="app dash-shell ui-layer">
      <header className="topbar">
        <button type="button" className="ghost-back" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Mulai Sesi</span>
        </button>
        <button type="button" className="brand brand-btn" onClick={onGoHome}>
          <BrandMark size={20} />
        </button>
      </header>

      <FadeContent trigger="mount" duration={0.35} className="dash-head">
        <div>
          <span className="lp-kicker">Dashboard Progres · {user?.name}</span>
          <h1 className="dash-title">
            <ShinyText text="Progres & Bank Koreksi" color="#b4b4bc" shineColor="#ffffff" speed={3.2} />
          </h1>
        </div>
        <div className={`streak-hero-badge ${metrics.streakDays > 0 ? 'lit' : ''}`}>
          <Flame size={18} />
          <div>
            <strong>{metrics.streakDays} Hari</strong>
            <span>{metrics.practicedToday ? 'Aktif hari ini' : 'Mulai streak hari ini'}</span>
          </div>
        </div>
      </FadeContent>

      {/* KPI Row */}
      <FadeContent trigger="mount" delay={0.05} duration={0.35} className="kpi-grid">
        <SpotlightCard className="kpi-card sp-surface" spotlightColor="#7dd3fc" intensity={0.12} borderGlow={0.45}>
          <span className="kpi-label"><Sparkles size={13} /> Total Sesi</span>
          <strong className="kpi-val"><CountUp to={metrics.totalSessions} duration={0.9} trigger="load" /></strong>
        </SpotlightCard>
        <SpotlightCard className="kpi-card sp-surface" spotlightColor="#4ade80" intensity={0.12} borderGlow={0.45}>
          <span className="kpi-label"><Award size={13} /> Rata-rata Skor</span>
          <strong className="kpi-val">
            {metrics.avgScore ? <CountUp to={metrics.avgScore} duration={1} trigger="load" /> : '—'}
          </strong>
        </SpotlightCard>
        <SpotlightCard className="kpi-card sp-surface" spotlightColor="#c084fc" intensity={0.12} borderGlow={0.45}>
          <span className="kpi-label"><Clock size={13} /> Menit Latihan</span>
          <strong className="kpi-val">
            <CountUp to={metrics.totalMinutes} duration={0.9} suffix=" m" trigger="load" />
          </strong>
        </SpotlightCard>
        <SpotlightCard className="kpi-card sp-surface" spotlightColor="#fb923c" intensity={0.12} borderGlow={0.45}>
          <span className="kpi-label"><BookMarked size={13} /> Bank Koreksi</span>
          <strong className="kpi-val"><CountUp to={metrics.corrections.length} duration={0.9} trigger="load" /></strong>
        </SpotlightCard>
      </FadeContent>

      {/* Fluency & Smart Roleplay Missions Strip */}
      <FadeContent trigger="mount" delay={0.08} duration={0.35} className="dash-fluency-strip">
        <div className="dash-fluency-item">
          <CheckCircle2 size={14} className="fluency-icon ok" />
          <span className="dash-fluency-label">Misi Tuntas</span>
          <strong>
            {metrics.missionsTotal > 0
              ? `${metrics.missionsCompleted}/${metrics.missionsTotal}`
              : '—'}
          </strong>
        </div>
        <div className="dash-fluency-item">
          <Gauge size={14} className="fluency-icon" />
          <span className="dash-fluency-label">Rata-rata Pace</span>
          <strong>{metrics.avgWpm ? `${metrics.avgWpm} WPM` : '—'}</strong>
        </div>
        <div className="dash-fluency-item">
          <MessageSquare size={14} className="fluency-icon warn" />
          <span className="dash-fluency-label">Filler / Sesi</span>
          <strong>{metrics.totalSessions ? metrics.avgFillers : '—'}</strong>
        </div>
      </FadeContent>

      {/* Score Trend + Category Breakdown */}
      <FadeContent trigger="mount" delay={0.1} duration={0.35} className="dash-charts-grid">
        <section className="dash-panel">
          <div className="panel-head">
            <h2>Tren Skor</h2>
            <span className="panel-meta">10 sesi terakhir</span>
          </div>
          <ScoreTrendChart trend={metrics.trend} />
        </section>

        <section className="dash-panel">
          <div className="panel-head">
            <h2>Per Kategori</h2>
            <span className="panel-meta">Sesi &amp; rata-rata</span>
          </div>
          {metrics.categoryStats.length === 0 ? (
            <div className="chart-empty">Belum ada data kategori.</div>
          ) : (
            <div className="cat-stat-list">
              {metrics.categoryStats.map((c) => {
                const m = MENTORS.find((x) => x.label === c.category || x.id === c.category);
                return (
                  <div key={c.category} className="cat-stat-row">
                    <div className="cat-stat-top">
                      <span className="cat-stat-name">
                        <span className="chip-dot" style={{ background: m?.accent || '#7dd3fc' }} />
                        {c.category}
                      </span>
                      <span className="cat-stat-meta">
                        {c.count} sesi{c.avgScore ? ` · ${c.avgScore}` : ''}
                      </span>
                    </div>
                    <div className="sc-bar">
                      <div
                        className="cat-stat-fill"
                        style={{
                          width: `${c.avgScore || Math.min(100, c.count * 25)}%`,
                          background: m?.accent || '#7dd3fc',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </FadeContent>

      {/* Personal Correction Bank */}
      <FadeContent trigger="mount" delay={0.15} duration={0.35} className="dash-panel">
        <div className="bank-head">
          <div>
            <h2>Bank Koreksi Pribadi</h2>
            <span className="panel-meta">Kalimat yang pernah diperbaiki — dengarkan &amp; latih ulang</span>
          </div>
          <div className="bank-search">
            <Search size={14} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari frasa…"
              aria-label="Cari koreksi"
            />
          </div>
        </div>

        <div className="bank-filters">
          {['Semua', ...MENTORS.map((m) => m.label)].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`voice-pill filter-pill ${filterCat === cat ? 'active' : ''}`}
              onClick={() => setFilterCat(cat)}
            >
              {filterCat === cat && (
                <motion.span
                  layoutId="bankFilterPill"
                  className="seg-indicator"
                  transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  aria-hidden="true"
                />
              )}
              <span className="seg-label">{cat}</span>
            </button>
          ))}
        </div>

        {filteredCorrections.length === 0 ? (
          <div className="chart-empty">
            {metrics.corrections.length === 0
              ? 'Belum ada koreksi tersimpan. Mulai sesi bicara untuk mengisi Bank Koreksi Anda.'
              : 'Tidak ada koreksi yang cocok dengan filter.'}
          </div>
        ) : (
          <div className="bank-list">
            {filteredCorrections.map((item) => (
              <div key={item.id} className="bank-item">
                <div className="bank-item-meta">
                  <span className="history-cat">{item.category} · {item.date}</span>
                  <div className="res-icons">
                    <button
                      type="button"
                      className="mini-icon"
                      onClick={() => speak(item.corrected)}
                      title="Dengarkan pelafalan"
                    >
                      <Volume2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon"
                      onClick={() => copyText(item.id, item.corrected)}
                      title="Salin"
                    >
                      {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                    <button
                      type="button"
                      className="bank-retry-btn"
                      onClick={() => onPracticeCategory(item.category)}
                    >
                      <span>Latih</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
                <p className="bank-orig">{item.original}</p>
                <p className="bank-fixed">{item.corrected}</p>
                {item.note && <p className="bank-note">{item.note}</p>}
              </div>
            ))}
          </div>
        )}
      </FadeContent>
    </div>
    </div>
  );
}
