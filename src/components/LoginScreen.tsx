import { useState, type FormEvent } from 'react';
import { ArrowRight, MapPin, Phone, ShieldCheck, Sparkles, User } from 'lucide-react';
import { squadStore } from '../store';
import type { Hostel, Student } from '../types/squad';

interface LoginScreenProps {
  hostels: Hostel[];
  onLogin: (student: Student) => void;
  initialError?: string | null;
}

async function hashPhoneNumber(tenDigitPhone: string): Promise<string> {
  const bytes = new TextEncoder().encode(tenDigitPhone);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `stu_${hex}`;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function LoginScreen({
  hostels,
  onLogin,
  initialError = null,
}: LoginScreenProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [hostelId, setHostelId] = useState(hostels[0]?.id ?? 'hostel_j');
  const [error, setError] = useState<string | null>(initialError);
  const [submitting, setSubmitting] = useState(false);
  const [returningMatch, setReturningMatch] = useState<{
    existing: Student;
    enteredName: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, '');

    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setSubmitting(true);
    try {
      setPhone('');
      const hashedId = await hashPhoneNumber(digits);

      const existing = await squadStore.findStudentById(hashedId);
      if (existing) {
        if (existing.name.toLowerCase() === trimmedName.toLowerCase()) {
          onLogin(existing);
          return;
        }
        setReturningMatch({ existing, enteredName: trimmedName });
        return;
      }

      const selectedHostel =
        hostels.find((h) => h.id === hostelId) ?? hostels[0];
      const roomPrefix = selectedHostel?.shortName.includes('K') ? 'K' : 'J';
      const newStudent: Student = {
        id: hashedId,
        name: trimmedName,
        hostelId: selectedHostel?.id ?? hostelId,
        room: `${roomPrefix}-Resident`,
        avatarInitials: computeInitials(trimmedName),
        dineCash: 0,
      };

      const saved = await squadStore.upsertStudent(newStudent);
      onLogin(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeepSavedName = () => {
    if (!returningMatch) return;
    try {
      onLogin(returningMatch.existing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    }
  };

  const handleUpdateName = async () => {
    if (!returningMatch) return;
    setSubmitting(true);
    try {
      const updated: Student = {
        ...returningMatch.existing,
        name: returningMatch.enteredName,
        avatarInitials: computeInitials(returningMatch.enteredName),
      };
      const saved = await squadStore.upsertStudent(updated);
      onLogin(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your name.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Hero */}
        <div className="rounded-3xl bg-gradient-to-br from-[#FF5200] to-[#ff7635] p-6 text-white shadow-lg">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">SquadCart</h1>
              <p className="text-xs font-medium text-orange-100">
                TIET Patiala · Team Foodies
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm font-medium leading-relaxed text-orange-50">
            Sign in with your hostel &amp; phone to join live squad orders, beat the ₹200 minimum, and split delivery at your hostel gate.
          </p>
        </div>

        {/* Sign-In Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {returningMatch ? (
            <div className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Welcome back, {returningMatch.existing.name}!
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  We found your account ({returningMatch.existing.dineCash} DineCash). Keep your saved name or update it to{' '}
                  <strong>{returningMatch.enteredName}</strong>?
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleKeepSavedName}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5200] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#e64a00]"
                >
                  Continue as {returningMatch.existing.name}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleUpdateName()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                >
                  Update name to {returningMatch.enteredName}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Student Sign In
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  No OTP needed. The number is masked and hashed locally with SHA-256.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-name"
                  className="block text-xs font-bold text-slate-700"
                >
                  Your Name
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-[#FF5200] focus-within:bg-white">
                  <User className="h-4 w-4 text-slate-400" />
                  <input
                    id="login-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Riya Malhotra"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-phone"
                  className="block text-xs font-bold text-slate-700"
                >
                  10-Digit Phone Number
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-[#FF5200] focus-within:bg-white">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-500">+91</span>
                  <input
                    id="login-phone"
                    type="password"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    autoComplete="new-password"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10 digits"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-hostel"
                  className="block text-xs font-bold text-slate-700"
                >
                  Your Hostel
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-[#FF5200] focus-within:bg-white">
                  <MapPin className="h-4 w-4 text-[#FF5200]" />
                  <select
                    id="login-hostel"
                    value={hostelId}
                    onChange={(e) => setHostelId(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                  >
                    {hostels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5200] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#e64a00] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Enter SquadCart'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Privacy first: your raw phone number is never stored or sent to the server.
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
