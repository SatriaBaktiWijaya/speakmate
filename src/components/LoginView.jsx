import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import FadeContent from '@/components/FadeContent';
import ShinyText from '@/components/ShinyText';

export function LoginView({ onBack, onComplete }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setErr('Masukkan nama Anda terlebih dahulu.');
      return;
    }
    const id = cleanEmail || cleanName.toLowerCase().replace(/\s+/g, '_');
    onComplete({
      id,
      name: cleanName,
      email: cleanEmail || `${id}@local`,
      loggedInAt: Date.now(),
    });
  };

  const handleGuest = () => {
    onComplete({
      id: 'guest',
      name: 'Tamu',
      email: 'guest@speakmate',
      isGuest: true,
      loggedInAt: Date.now(),
    });
  };

  return (
    <div className="app auth-shell">
      <header className="topbar">
        <button type="button" className="ghost-back" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Kembali</span>
        </button>
        <span className="brand">SpeakMate</span>
      </header>

      <main className="auth-stage">
        <FadeContent trigger="mount" duration={0.32} className="auth-card">
          <h2 className="auth-title">
            <ShinyText text="Masuk Sesi" color="#b4b4bc" shineColor="#ffffff" speed={3.2} />
          </h2>

          <form onSubmit={handleSubmit} className="auth-form">
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErr('');
              }}
              placeholder="Nama Anda"
              autoFocus
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (opsional, untuk simpan histori)"
            />

            {err && <p className="error-text">{err}</p>}

            <button type="submit" className="speak-btn auth-submit">
              <span>Lanjutkan</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <button type="button" className="guest-link" onClick={handleGuest}>
            Lanjut sebagai Tamu
          </button>
        </FadeContent>
      </main>
    </div>
  );
}
