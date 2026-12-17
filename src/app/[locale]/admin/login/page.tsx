"use client";
import { useState } from 'react';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.requiresVerification && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setPin('');
        setTotpCode('');
      } else {
        setError(data.error || 'Invalid credentials / שגיאה בפרטים');
      }
    } catch {
      setError('Connection error / שגיאת תקשורת');
    } finally {
      setLoading(false);
    }
  };

  const submitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken, pin, totpCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        window.location.href = '/he/admin';
      } else {
        if (res.status === 401 && data.error?.includes('expired')) {
          setChallengeToken(null);
        }
        setError(data.error || 'Invalid PIN or 2FA code / קוד PIN או אימות שגוי');
      }
    } catch {
      setError('Connection error / שגיאת תקשורת');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      {!challengeToken ? (
        <form
          onSubmit={submitCredentials}
          className="bg-background border border-border p-10 shadow-sm w-96 flex flex-col gap-6"
        >
          <h1 className="text-2xl font-medium font-sans text-center uppercase tracking-widest border-b border-border pb-4">
            Admin Portal
          </h1>
          {error && (
            <p className="text-xs text-red-500 text-center">{error}</p>
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="border-b border-border p-3 outline-none focus:border-accent text-sm bg-transparent"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="border-b border-border p-3 outline-none focus:border-accent text-sm bg-transparent"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-accent text-accent-foreground p-3 mt-4 uppercase font-semibold tracking-wider text-xs hover:opacity-90 transition disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Login Securely'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={submitVerification}
          className="bg-background border border-border p-10 shadow-sm w-96 flex flex-col gap-6"
        >
          <div className="border-b border-border pb-4 text-center">
            <h1 className="text-xl font-medium font-sans uppercase tracking-widest">
              Security Verification
            </h1>
            <p className="text-xs text-muted-foreground mt-2">
              Enter your Admin PIN and 6-digit 2FA code
            </p>
          </div>
          {error && (
            <p className="text-xs text-red-500 text-center">{error}</p>
          )}
          <input
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Admin PIN"
            value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
            required
            autoFocus
            className="border-b border-border p-3 outline-none focus:border-accent text-sm bg-transparent tracking-[0.3em] text-center"
          />
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6-Digit 2FA Code"
            value={totpCode}
            onChange={e => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
            className="border-b border-border p-3 outline-none focus:border-accent text-sm bg-transparent tracking-[0.3em] text-center"
          />
          <button
            type="submit"
            disabled={loading || totpCode.length !== 6 || pin.length === 0}
            className="bg-accent text-accent-foreground p-3 mt-2 uppercase font-semibold tracking-wider text-xs hover:opacity-90 transition disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Verify & Enter'}
          </button>
          <button
            type="button"
            onClick={() => {
              setChallengeToken(null);
              setError('');
              setPin('');
              setTotpCode('');
            }}
            className="text-xs text-muted-foreground hover:text-foreground uppercase tracking-wider transition"
          >
            ← Back to Login
          </button>
        </form>
      )}
    </div>
  );
}
