import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import FadeContent from '@/components/FadeContent';
import ShinyText from '@/components/ShinyText';
import SpotlightCard from '@/components/SpotlightCard';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { BrandMark } from '@/components/BrandMark';
import {
  isSupabaseConfigured,
  mapSupabaseUser,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '@/lib/supabase';

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function LoginView({ onBack, onComplete }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogle = async () => {
    setBusy(true);
    setErr('');
    setInfo('');
    try {
      await signInWithGoogle();
    } catch (e) {
      const msg = e?.message || 'Gagal masuk dengan Google.';
      setErr(
        msg.toLowerCase().includes('provider')
          ? 'Provider Google belum diaktifkan di Supabase Dashboard → Auth → Providers → Google.'
          : msg
      );
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErr('Isi email dan password terlebih dahulu.');
      return;
    }

    if (!isSupabaseConfigured) {
      setErr('Autentikasi akun memerlukan konfigurasi Supabase. Gunakan mode Tamu untuk mencoba.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const cleanName = name.trim() || cleanEmail.split('@')[0];
        const data = await signUpWithEmail(cleanEmail, password, cleanName);
        if (data.session && data.user) {
          onComplete(mapSupabaseUser(data.user));
        } else {
          setInfo('Akun dibuat! Cek inbox email Anda untuk verifikasi, lalu masuk.');
          setMode('login');
        }
      } else {
        const data = await signInWithEmail(cleanEmail, password);
        if (data.user) {
          onComplete(mapSupabaseUser(data.user));
        }
      }
    } catch (e) {
      setErr(e?.message || 'Gagal autentikasi.');
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = () => {
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    onComplete({
      id: `guest_${randomPart}`,
      name: 'Tamu',
      email: 'guest@speakmate',
      isGuest: true,
      isCloud: false,
    });
  };

  return (
    <div className="page-frame">
      <AmbientBackdrop color="#7dd3fc" intensity={0.62} opacity={0.35} />
      <div className="app auth-shell ui-layer">
        <header className="topbar">
          <button type="button" className="ghost-back" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>Beranda</span>
          </button>
          <BrandMark size={20} />
        </header>

        <main className="auth-stage">
          <FadeContent trigger="mount" duration={0.32} className="auth-wrap">
            <SpotlightCard
              className="auth-card sp-surface"
              spotlightColor="#7dd3fc"
              intensity={0.14}
              borderGlow={0.5}
              spotlightSize={280}
            >
          <div className="auth-brand-icon">
            <BrandMark size={30} iconOnly />
          </div>
          <h2 className="auth-title">
            <ShinyText
              text={mode === 'login' ? 'Masuk Akun' : 'Buat Akun'}
              color="#b4b4bc"
              shineColor="#ffffff"
              speed={3.2}
            />
          </h2>

          {isSupabaseConfigured ? (
            <>
              <button
                type="button"
                className="google-btn"
                onClick={handleGoogle}
                disabled={busy}
              >
                <GoogleIcon />
                <span>Lanjutkan dengan Google</span>
              </button>

              <div className="auth-divider">
                <span>atau email</span>
              </div>

              <div className="auth-tabs" role="tablist">
                {[
                  { id: 'login', label: 'Masuk' },
                  { id: 'signup', label: 'Daftar' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`auth-tab ${mode === tab.id ? 'active' : ''}`}
                    onClick={() => {
                      setMode(tab.id);
                      setErr('');
                      setInfo('');
                    }}
                  >
                    {mode === tab.id && (
                      <motion.span
                        layoutId="authTabPill"
                        className="auth-tab-pill"
                        transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="seg-label">{tab.label}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="auth-form">
                {mode === 'signup' && (
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap"
                    autoComplete="name"
                  />
                )}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  autoComplete="email"
                  required
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 6 karakter)"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={6}
                  required
                />

                {err && <p className="error-text">{err}</p>}
                {info && <p className="info-text">{info}</p>}

                <button type="submit" className="speak-btn auth-submit" disabled={busy}>
                  <span>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}</span>
                  {!busy && <ArrowRight size={16} />}
                </button>
              </form>
            </>
          ) : (
            <p className="info-text">
              Autentikasi akun belum aktif di lingkungan ini. Lanjutkan dengan sesi Tamu sementara.
            </p>
          )}

            <button type="button" className="guest-link" onClick={handleGuest} disabled={busy}>
              Lanjut sebagai Tamu (tanpa sinkronisasi cloud)
            </button>
            </SpotlightCard>
          </FadeContent>
        </main>
      </div>
    </div>
  );
}
