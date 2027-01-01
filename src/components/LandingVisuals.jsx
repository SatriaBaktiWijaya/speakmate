import { useEffect, useState } from 'react';
import { ArrowRight, Check, FileText, Flame, Mic, Shield, Sparkles, X } from 'lucide-react';

/**
 * 1. Bidirectional Real-Time Voice Stream Diorama
 * Shows user voice <-> live WebSocket signal <-> AI mentor voice with zero words needed.
 */
export function LiveVoiceVisual() {
  const voices = ['Aoede', 'Charon', 'Puck', 'Kore', 'Fenrir', 'Zephyr'];
  const [voiceIdx, setVoiceIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setVoiceIdx((i) => (i + 1) % voices.length), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="vis-stage vis-voice" aria-hidden="true">
      <div className="vis-node">
        <div className="vis-avatar user">
          <Mic size={16} />
        </div>
        <div className="vis-eq eq-user">
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="vis-tag">Anda</span>
      </div>

      <div className="vis-stream">
        <svg viewBox="0 0 220 48" className="vis-stream-svg" fill="none">
          <path
            d="M8 16 C 64 16, 156 16, 212 16"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          <path
            d="M8 32 C 64 32, 156 32, 212 32"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          <circle r="3.5" fill="#ffffff" className="packet-right">
            <animateMotion dur="2.1s" repeatCount="indefinite" path="M8 16 L212 16" />
          </circle>
          <circle r="3.5" fill="#7dd3fc" className="packet-left">
            <animateMotion dur="2.1s" begin="0.9s" repeatCount="indefinite" path="M212 32 L8 32" />
          </circle>
        </svg>
        <span className="vis-latency-pill">Live · 24kHz</span>
      </div>

      <div className="vis-node">
        <div className="vis-avatar ai">
          <Sparkles size={16} />
        </div>
        <div className="vis-eq eq-ai">
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="vis-tag voice-cycle" key={voices[voiceIdx]}>
          {voices[voiceIdx]}
        </span>
      </div>
    </div>
  );
}

/**
 * 2. Live Grammar Correction Morph Diorama
 * Cycles smoothly between wrong phrasing (struck red) and natural fix (crisp green).
 */
const GRAMMAR_CASES = [
  { pre: 'Yesterday I', bad: 'go', good: 'went', post: 'to work.' },
  { pre: 'I have 2 years', bad: 'experience', good: 'of experience.', post: '' },
  { pre: 'Let us', bad: 'discuss about', good: 'discuss', post: 'the plan.' },
];

export function GrammarFixVisual() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % GRAMMAR_CASES.length), 3200);
    return () => clearInterval(id);
  }, []);

  const item = GRAMMAR_CASES[idx];

  return (
    <div className="vis-stage vis-grammar" aria-hidden="true">
      <div className="gm-card" key={idx}>
        <div className="gm-row gm-bad-row">
          <span className="gm-dot bad" />
          <span className="gm-text">
            {item.pre} <del className="gm-strike">{item.bad}</del> {item.post}
          </span>
        </div>
        <div className="gm-divider" />
        <div className="gm-row gm-good-row">
          <span className="gm-check">
            <Check size={11} />
          </span>
          <span className="gm-text good">
            {item.pre} <strong className="gm-hl">{item.good}</strong> {item.post}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * 3. Strict Topic Guardrail Diorama
 * Visually shows off-topic prompts (code, math) blocked while on-topic passes cleanly.
 */
export function TopicGuardrailVisual() {
  return (
    <div className="vis-stage vis-guard" aria-hidden="true">
      <div className="guard-track">
        <span className="guard-chip blocked">
          <X size={11} />
          Python code
        </span>
        <span className="guard-chip blocked delay-1">
          <X size={11} />
          ∫ x² dx
        </span>
      </div>

      <div className="guard-core">
        <div className="guard-pulse" />
        <div className="guard-shield">
          <Shield size={18} />
        </div>
      </div>

      <div className="guard-track right">
        <span className="guard-chip allowed">
          <Check size={11} />
          Interview
        </span>
        <span className="guard-chip allowed delay-2">
          <Check size={11} />
          Café order
        </span>
      </div>
    </div>
  );
}

/**
 * 4. Multi-Language ID <-> EN / JP Bridge Diorama
 */
const BILINGUAL_PAIRS = [
  { id: '“Halo, nama saya…”', target: '“Hi, my name is…”', toCode: 'EN' },
  { id: '“Pesan es kopi satu”', target: '“アイスコーヒーを一つください”', toCode: 'JP' },
  { id: '“Boleh minta menunya?”', target: '“Could I see the menu, please?”', toCode: 'EN' },
];

export function BilingualBridgeVisual() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % BILINGUAL_PAIRS.length), 3400);
    return () => clearInterval(id);
  }, []);

  const pair = BILINGUAL_PAIRS[idx];

  return (
    <div className="vis-stage vis-bilingual" aria-hidden="true">
      <div className="bi-stack" key={idx}>
        <div className="bi-pill">
          <span className="bi-code">ID</span>
          <span className="bi-phrase">{pair.id}</span>
        </div>
        <div className="bi-bridge">
          <span className="bi-dot" />
        </div>
        <div className="bi-pill en">
          <span className="bi-code en">{pair.toCode}</span>
          <span className="bi-phrase">{pair.target}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 5. Session Score & Summary Gauge Diorama
 */
export function SessionScoreVisual() {
  return (
    <div className="vis-stage vis-score" aria-hidden="true">
      <div className="sc-gauge">
        <svg viewBox="0 0 80 80" className="sc-svg">
          <circle cx="40" cy="40" r="32" className="sc-track" />
          <circle cx="40" cy="40" r="32" className="sc-arc" />
        </svg>
        <span className="sc-num">92</span>
      </div>

      <div className="sc-bars">
        <div className="sc-bar-row">
          <span>Grammar</span>
          <div className="sc-bar">
            <div className="sc-fill w-92" />
          </div>
        </div>
        <div className="sc-bar-row">
          <span>Kelancaran</span>
          <div className="sc-bar">
            <div className="sc-fill w-86" />
          </div>
        </div>
        <div className="sc-bar-row">
          <span>Fokus</span>
          <div className="sc-bar">
            <div className="sc-fill w-96" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 6. Custom Scenario Diorama (JD / Slide -> Tailored Mentor Question)
 */
const CUSTOM_CASES = [
  { tag: 'Job Desc', snippet: 'React · Frontend', question: '“Explain a tough React bug you solved.”' },
  { tag: 'Slide Pitch', snippet: 'AI Voice SaaS', question: '“What makes your voice flow unique?”' },
];

export function CustomContextVisual() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % CUSTOM_CASES.length), 3400);
    return () => clearInterval(id);
  }, []);

  const item = CUSTOM_CASES[idx];

  return (
    <div className="vis-stage vis-custom" aria-hidden="true">
      <div className="cc-flow" key={idx}>
        <div className="cc-doc">
          <FileText size={14} />
          <div>
            <span className="cc-tag">{item.tag}</span>
            <span className="cc-sub">{item.snippet}</span>
          </div>
        </div>
        <ArrowRight size={15} className="cc-arrow" />
        <div className="cc-q">{item.question}</div>
      </div>
    </div>
  );
}

/**
 * 7. Daily Streak + Personal Correction Bank Diorama
 */
export function StreakBankVisual() {
  return (
    <div className="vis-stage vis-streak" aria-hidden="true">
      <div className="st-flame-box">
        <div className="st-flame-icon">
          <Flame size={20} />
        </div>
        <div className="st-flame-meta">
          <strong>7 Hari</strong>
          <span>Streak</span>
        </div>
      </div>

      <div className="st-spark-box">
        <svg viewBox="0 0 140 52" className="st-spark-svg" fill="none">
          <path
            d="M6 40 L34 32 L62 35 L92 20 L132 10"
            stroke="#4ade80"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="st-spark-line"
          />
          <circle cx="132" cy="10" r="3.5" fill="#4ade80" />
        </svg>
        <div className="st-bank-chip">
          <Check size={11} />
          <span>14 frasa tersimpan</span>
        </div>
      </div>
    </div>
  );
}
