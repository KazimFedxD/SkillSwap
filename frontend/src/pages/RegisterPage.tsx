import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Coins,
  Cpu,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../api/users';
import { AuthPortal3D, type AuthFocusState } from '../components/3d/AuthPortal3D';
import { Button, Input, SkillSwapLogo } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';
import { extractErrorMessage } from '../utils/errors';
import { soundFX } from '../utils/soundEffects';
import { validateEmail } from '../utils/validation';

type RegisterStep =
  | 'username'
  | 'email'
  | 'password'
  | 'creating'
  | 'created'
  | 'interests'
  | 'entering';

const FALLBACK_INTERESTS = [
  'Coding & AI',
  'UI/UX Design',
  'Sketching & Art',
  'Video & Motion',
  '3D & Game Dev',
  'Music & Audio',
  'Writing & Copy',
  'Data & Analytics',
  'Marketing & Growth',
  'Tutoring & Languages',
];

export const USER_INTERESTS_STORAGE_KEY = 'skillswap_user_interests';

export function RegisterPage() {
  const { register, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const categoriesQuery = useCategories();

  const [step, setStep] = useState<RegisterStep>('username');
  const [frontFace, setFrontFace] = useState<'username' | 'password'>('username');
  const [backFace, setBackFace] = useState<'email' | 'interests'>('email');
  const [flipDeg, setFlipDeg] = useState<0 | 180 | 360 | 540>(0);

  const [username, setUsername] = useState('');
  const [isMorphingUsername, setIsMorphingUsername] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState('');
  const [autoLoggedIn, setAutoLoggedIn] = useState(true);

  const [typingPulse, setTypingPulse] = useState(0);
  const [createStage, setCreateStage] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const morphTimerRef = useRef<number | null>(null);

  const isCreatingOverlay = step === 'creating' || step === 'created';
  const isEnteringOverlay = step === 'entering';

  const interestOptions = useMemo(() => {
    const apiCategories = (categoriesQuery.data ?? []).map((c) => c.name).filter(Boolean);
    const merged = Array.from(new Set([...apiCategories, ...FALLBACK_INTERESTS]));
    return merged.slice(0, 12);
  }, [categoriesQuery.data]);

  const focusedField: AuthFocusState =
    step === 'username'
      ? 'username'
      : step === 'email'
        ? 'email'
        : step === 'interests' || step === 'entering'
          ? 'interests'
          : 'password';

  useEffect(() => {
    return () => {
      if (morphTimerRef.current !== null) {
        window.clearTimeout(morphTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (step === 'username') {
      const t = window.setTimeout(() => usernameInputRef.current?.focus(), 380);
      return () => window.clearTimeout(t);
    }
    if (step === 'email') {
      const t = window.setTimeout(() => emailInputRef.current?.focus(), 380);
      return () => window.clearTimeout(t);
    }
    if (step === 'password') {
      const t = window.setTimeout(() => passwordInputRef.current?.focus(), 380);
      return () => window.clearTimeout(t);
    }
  }, [step]);

  useEffect(() => {
    if (step !== 'creating') {
      setCreateStage(0);
      return;
    }
    const t1 = window.setTimeout(() => setCreateStage(1), 240);
    const t2 = window.setTimeout(() => setCreateStage(2), 540);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [step]);

  const handleConfirmUsername = (e: FormEvent) => {
    e.preventDefault();
    if (isMorphingUsername) return;
    setSubmitError(null);

    const trimmed = username.trim();
    if (!trimmed) {
      setFieldErrors({ username: 'Username is required.' });
      return;
    }
    if (trimmed.length > 50) {
      setFieldErrors({ username: 'Username must be 50 characters or fewer.' });
      return;
    }

    setFieldErrors({});
    setIsMorphingUsername(true);
    setTypingPulse((p) => p + 2);
    soundFX.playSwapSimulation();

    morphTimerRef.current = window.setTimeout(() => {
      setIsMorphingUsername(false);
      setBackFace('email');
      setStep('email');
      setFlipDeg(180);
    }, 660);
  };

  const handleSwapBackToUsername = () => {
    if (isCreatingOverlay || isMorphingUsername) return;
    setSubmitError(null);
    setFieldErrors({});
    soundFX.playHoverBlip();
    setFrontFace('username');
    setStep('username');
    setFlipDeg(0);
  };

  const handleSwapToPassword = (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setFieldErrors({ email: 'Email address is required.' });
      return;
    }
    if (!validateEmail(trimmed)) {
      setFieldErrors({ email: 'Enter a valid email address.' });
      return;
    }

    setFieldErrors({});
    soundFX.playSwapSimulation();
    setFrontFace('password');
    setStep('password');
    setFlipDeg(360);
  };

  const handleSwapBackToEmail = () => {
    if (isCreatingOverlay) return;
    setSubmitError(null);
    setFieldErrors({});
    soundFX.playHoverBlip();
    setBackFace('email');
    setStep('email');
    setFlipDeg(180);
  };

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors: Record<string, string> = {};
    if (!password.trim()) {
      errors.password = 'Password cannot be empty or whitespace.';
    } else if (password.length < 6) {
      errors.password = 'Use at least 6 characters for security.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setStep('creating');
    soundFX.playSelectPing();

    const startedAt = Date.now();
    try {
      const result = await register(
        {
          username: username.trim(),
          email: email.trim(),
          password,
        },
        { keepOnOnboarding: true }
      );
      setAutoLoggedIn(result.autoLoggedIn);

      const elapsed = Date.now() - startedAt;
      if (elapsed < 820) {
        await new Promise((r) => setTimeout(r, 820 - elapsed));
      }

      setStep('created');
      soundFX.playSwapSimulation();

      await new Promise((r) => setTimeout(r, 460));
      setBackFace('interests');
      setStep('interests');
      setFlipDeg(540);
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 550) {
        await new Promise((r) => setTimeout(r, 550 - elapsed));
      }
      setStep('password');
      setSubmitError(extractErrorMessage(err, 'Could not create your account.'));
    }
  };

  const toggleInterest = (label: string) => {
    setTypingPulse((p) => p + 1);
    setSelectedInterests((prev) => {
      if (prev.includes(label)) {
        soundFX.playHoverBlip();
        return prev.filter((item) => item !== label);
      }
      soundFX.playSelectPing();
      return [...prev, label];
    });
  };

  const handleAddCustomInterest = () => {
    const cleaned = customInterest.trim();
    if (!cleaned) return;
    if (!selectedInterests.includes(cleaned)) {
      setSelectedInterests((prev) => [...prev, cleaned]);
      soundFX.playSelectPing();
      setTypingPulse((p) => p + 1);
    }
    setCustomInterest('');
  };

  const handleEnterWebsite = async (skip = false) => {
    const finalInterests = skip ? [] : selectedInterests;
    setStep('entering');
    soundFX.playSwapSimulation();

    try {
      localStorage.setItem(USER_INTERESTS_STORAGE_KEY, JSON.stringify(finalInterests));
    } catch {
      // Ignore storage quota issues
    }

    if (autoLoggedIn && finalInterests.length > 0) {
      try {
        await usersApi.updateMe({
          bio: `Interested in: ${finalInterests.join(', ')}`.slice(0, 500),
        });
      } catch {
        // Non-blocking: interests remain saved locally
      }
    }

    await new Promise((r) => setTimeout(r, 450));
    completeOnboarding();

    if (autoLoggedIn) {
      toast.success(
        finalInterests.length > 0
          ? `Welcome, @${username.trim()}! Personalized for ${finalInterests[0]}.`
          : `Account created! Welcome to SkillSwap, @${username.trim()}.`
      );
      navigate('/marketplace', { replace: true });
    } else {
      toast.success('Account created! Please sign in with your credentials.');
      navigate('/login', { replace: true });
    }
  };

  const createMessages = [
    '01 // Allocating SkillSwap identity node...',
    '02 // Encrypting credentials & key vault...',
    '03 // Minting FavourPoints & reputation ledger...',
  ];

  const isFrontVisible = flipDeg % 360 === 0;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#040712] text-slate-100 selection:bg-cyan-500 selection:text-slate-950 relative overflow-hidden">
      {/* Global Cyber Background Grid + Neon Ambient Orbs */}
      <div className="pointer-events-none fixed inset-0 bg-grid-pattern opacity-45" />
      <div className="pointer-events-none fixed -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-indigo-600/20 blur-[110px]" />
      <div className="pointer-events-none fixed -bottom-32 -right-32 h-[480px] w-[480px] rounded-full bg-cyan-500/15 blur-[110px]" />

      {/* Left Brand & Interactive 3D Showcase (identical to LoginPage) */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-cyan-500/15 bg-[#050916]/90 p-8 xl:p-10 relative overflow-hidden z-10">
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
            <SkillSwapLogo size={42} showText={true} />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-[11px] font-mono font-semibold text-cyan-300">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            CYBER AUTH VAULT
          </span>
        </div>

        {/* Interactive 3D Portal Canvas */}
        <div className="relative z-10 my-4 flex-1 min-h-[300px] max-h-[410px] w-full rounded-3xl border border-cyan-500/25 bg-[#03060f] overflow-hidden shadow-[0_0_45px_-10px_rgba(6,182,212,0.28)]">
          <AuthPortal3D
            focusedField={focusedField}
            showPassword={showPassword}
            isSubmitting={isCreatingOverlay || isEnteringOverlay}
            submittingLabel={
              isEnteringOverlay ? 'Launching SkillSwap...' : 'Creating Account...'
            }
            hasError={Boolean(submitError)}
            typingPulse={typingPulse}
          />
        </div>

        <div className="relative z-10 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight leading-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-white to-indigo-300">
              Forge your verified skill ledger.
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              Claim your alias, swap through encrypted credential mode, select your skill
              interests, and enter the SkillSwap network.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/15 bg-slate-900/55 p-3 transition-all hover:border-amber-400/35">
              <Coins className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
              <div className="text-[11px]">
                <p className="font-semibold text-white">FavourPoints</p>
                <p className="text-slate-400 mt-0.5 leading-snug">
                  Escrowed wallet with auto-refunds.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/15 bg-slate-900/55 p-3 transition-all hover:border-emerald-400/35">
              <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-[11px]">
                <p className="font-semibold text-white">Reputation</p>
                <p className="text-slate-400 mt-0.5 leading-snug">
                  Permanent peer-verified standing.
                </p>
              </div>
            </div>
          </div>

          <p className="text-[11px] font-mono text-slate-500">
            SYS.STATUS // JWT + AUTOMATIC REFRESH ROTATION
          </p>
        </div>
      </aside>

      {/* Right Cyber 3D Swap Onboarding Stage */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-3.5 sm:px-8 py-5 sm:py-10 relative z-10">
        <div className="w-full max-w-md space-y-4 sm:space-y-5">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-cyan-500/20">
            <Link to="/" className="inline-flex items-center gap-2">
              <SkillSwapLogo size={32} showText={true} />
            </Link>
            <Link
              to="/marketplace"
              className="text-xs font-mono font-semibold text-cyan-400 hover:underline"
            >
              MARKETPLACE &rarr;
            </Link>
          </div>

          {/* Mobile 3D Interactive Strip */}
          <div className="lg:hidden h-36 sm:h-44 w-full rounded-2xl border border-cyan-500/30 bg-[#03060f] overflow-hidden shadow-lg shadow-cyan-500/10">
            <AuthPortal3D
              focusedField={focusedField}
              showPassword={showPassword}
              isSubmitting={isCreatingOverlay || isEnteringOverlay}
              submittingLabel={
                isEnteringOverlay ? 'Launching SkillSwap...' : 'Creating Account...'
              }
              hasError={Boolean(submitError)}
              typingPulse={typingPulse}
            />
          </div>

          {/* 3D Spinning Entrance + Multi-Flip Swap Card */}
          <div className="animate-cyber-spin-in perspective-1200">
            <div
              className="relative grid preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{ transform: `rotateY(${flipDeg}deg)` }}
            >
              {/* ================= FRONT SLOT (0° & 360°): USERNAME or PASSWORD ================= */}
              <div
                className={`col-start-1 row-start-1 backface-hidden rounded-3xl p-[1.5px] transition-colors duration-300 ${
                  frontFace === 'username'
                    ? 'bg-gradient-to-tr from-teal-400 via-cyan-400 to-indigo-500 shadow-[0_0_50px_-10px_rgba(45,212,191,0.45)]'
                    : step === 'created'
                      ? 'bg-gradient-to-tr from-emerald-400 via-cyan-400 to-emerald-500 shadow-[0_0_55px_-8px_rgba(16,185,129,0.65)]'
                      : submitError
                        ? 'bg-gradient-to-tr from-rose-500 via-orange-500 to-rose-600 shadow-[0_0_45px_-8px_rgba(244,63,94,0.5)]'
                        : 'bg-gradient-to-tr from-purple-500 via-pink-500 to-cyan-400 shadow-[0_0_50px_-10px_rgba(168,85,247,0.45)]'
                } ${!isFrontVisible ? 'pointer-events-none' : ''}`}
              >
                {frontFace === 'username' ? (
                  /* --- STEP 1: USERNAME + MAGICAL MORPH TO LOGO --- */
                  <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-5 sm:space-y-6">
                    <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
                      <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-teal-400 to-transparent animate-cyber-shimmer" />
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-teal-300 mb-2">
                          <span>01 // ALIAS NODE</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                          Get started on SkillSwap
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          Already have an account?{' '}
                          <Link
                            to="/login"
                            className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            Sign in
                          </Link>
                        </p>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-teal-400/30 bg-teal-400/10 text-teal-300">
                        <User className="h-5 w-5" />
                      </div>
                    </div>

                    <form onSubmit={handleConfirmUsername} className="space-y-5" noValidate>
                      {/* Glowing Animated Username Box with Magical Morph to Logo Overlay */}
                      <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-teal-400/75 via-cyan-500/75 to-indigo-500/75 shadow-[0_0_25px_-5px_rgba(45,212,191,0.45)]">
                        <div className="relative rounded-[15px] bg-[#0a1022] p-3.5 overflow-hidden min-h-[104px]">
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/70 to-transparent animate-cyber-shimmer" />

                          {/* Input dissolves smoothly into center when morphing */}
                          <div className={isMorphingUsername ? 'animate-magic-text-out pointer-events-none' : ''}>
                            <Input
                              ref={usernameInputRef}
                              label="Username"
                              labelClassName="text-teal-200 font-mono uppercase tracking-wider text-[11px]"
                              type="text"
                              autoComplete="username"
                              placeholder="alice_dev"
                              maxLength={50}
                              value={username}
                              onChange={(e) => {
                                setUsername(e.target.value);
                                setTypingPulse((p) => p + 1);
                                if (fieldErrors.username) setFieldErrors({});
                              }}
                              error={fieldErrors.username}
                              hint={`${username.trim().length} / 50 characters`}
                              leftIcon={<User className="h-4 w-4 text-teal-400" />}
                              className="bg-[#050814] border-teal-400/30 text-white placeholder:text-slate-500 focus:border-teal-300"
                              required
                            />
                          </div>

                          {/* Magical Morph Effect: Username -> SkillSwap Logo -> Glowing Vanish */}
                          {isMorphingUsername && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#070d1e]/80 backdrop-blur-sm"
                            >
                              <div className="relative flex items-center justify-center">
                                <span className="font-mono text-sm font-bold text-teal-300 animate-magic-text-out">
                                  @{username.trim()}
                                </span>
                                <div className="absolute h-20 w-20 rounded-full border-2 border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.75)] animate-magic-ring-pop" />
                                <div className="absolute animate-magic-logo-vanish drop-shadow-[0_0_24px_rgba(45,212,191,0.85)]">
                                  <SkillSwapLogo size={54} orbitSpeed="fast" />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Confirm Username Button */}
                      <button
                        type="submit"
                        disabled={isMorphingUsername}
                        className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-500 to-indigo-600 p-[1px] shadow-[0_0_30px_-4px_rgba(45,212,191,0.55)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_40px_-2px_rgba(34,211,238,0.75)] active:scale-[0.98] disabled:opacity-75"
                      >
                        <div className="relative flex items-center justify-center gap-2.5 rounded-[15px] bg-[#080e20]/75 px-5 py-3.5 font-mono text-sm font-bold uppercase tracking-widest text-white transition-colors group-hover:bg-transparent">
                          <span>{isMorphingUsername ? 'Syncing Alias...' : 'Confirm Username'}</span>
                          <ArrowLeftRight className="h-4 w-4 text-teal-300 transition-transform duration-500 group-hover:rotate-180 group-hover:text-white" />
                        </div>
                      </button>
                    </form>

                    <div className="pt-4 border-t border-cyan-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <Link to="/" className="hover:text-cyan-300 transition-colors">
                        &larr; Back to Home
                      </Link>
                      <Link to="/marketplace" className="hover:text-cyan-300 transition-colors">
                        Browse without signing up
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* --- STEP 3: PASSWORD + CONFIRM PASSWORD + CREATING ACCOUNT SCANNER --- */
                  <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-4 sm:space-y-5">
                    {/* Cyber Creating Account Laser Scan Overlay */}
                    {isCreatingOverlay && (
                      <div className="pointer-events-none absolute inset-0 z-20 bg-[#050916]/90 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                        <div
                          className={`pointer-events-none absolute left-0 right-0 h-[2px] animate-cyber-scan ${
                            step === 'created'
                              ? 'bg-emerald-400 shadow-[0_0_20px_4px_rgba(16,185,129,0.9)]'
                              : 'bg-cyan-400 shadow-[0_0_20px_4px_rgba(34,211,238,0.9)]'
                          }`}
                        />

                        {step === 'created' ? (
                          <div className="space-y-3 animate-fade-in">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/20 text-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.6)]">
                              <CheckCircle2 className="h-8 w-8" />
                            </div>
                            <h3 className="font-mono text-lg font-extrabold tracking-widest uppercase text-emerald-400">
                              Account Created
                            </h3>
                            <p className="font-mono text-xs text-slate-300">
                              Loading Interest Calibration...
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-4 w-full max-w-xs">
                            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                              <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/70 animate-orbit-fast" />
                              <div className="absolute inset-2 rounded-full border-2 border-purple-400/70 animate-orbit-reverse" />
                              <Cpu className="h-6 w-6 text-cyan-300" />
                            </div>
                            <div>
                              <h3 className="font-mono text-sm font-extrabold uppercase tracking-widest text-cyan-300">
                                Creating Account...
                              </h3>
                              <p className="mt-1.5 font-mono text-[11px] text-slate-300">
                                {createMessages[createStage] ?? createMessages[0]}
                              </p>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-pink-500 transition-all duration-300"
                                style={{ width: `${(createStage + 1) * 32}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Top Locked Identity Pill + Swap Back */}
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-purple-500/30 bg-purple-500/10 px-3.5 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-cyan-400 shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white truncate">
                          @{username.trim()} &middot; {email.trim()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleSwapBackToEmail}
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-400/30 bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] font-bold text-purple-300 hover:text-white hover:border-cyan-400 transition-colors shrink-0"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        <span>Swap</span>
                      </button>
                    </div>

                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-purple-300 mb-2">
                        <span>03 // ACCESS KEY</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                        Set your password
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        Create and confirm your secret key to mint your account.
                      </p>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-200 animate-fade-in"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <form onSubmit={handleCreateAccount} className="space-y-4" noValidate>
                      <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-purple-500/70 via-pink-500/70 to-cyan-500/70 shadow-[0_0_25px_-5px_rgba(168,85,247,0.4)]">
                        <div className="relative rounded-[15px] bg-[#0a1022] p-3.5 space-y-3.5 overflow-hidden">
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-pink-400/70 to-transparent animate-cyber-shimmer" />
                          <Input
                            ref={passwordInputRef}
                            label="Password"
                            labelClassName="text-purple-200 font-mono uppercase tracking-wider text-[11px]"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="At least 6 characters"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setTypingPulse((p) => p + 1);
                              if (fieldErrors.password) {
                                setFieldErrors((prev) => ({ ...prev, password: '' }));
                              }
                            }}
                            error={fieldErrors.password}
                            leftIcon={<Lock className="h-4 w-4 text-purple-400" />}
                            rightElement={
                              <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                className="p-1 text-slate-400 hover:text-white transition-colors"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            }
                            className="bg-[#050814] border-purple-500/30 text-white placeholder:text-slate-500 focus:border-pink-400"
                            required
                          />

                          <Input
                            label="Confirm Password"
                            labelClassName="text-purple-200 font-mono uppercase tracking-wider text-[11px]"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Repeat your password"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              setTypingPulse((p) => p + 1);
                              if (fieldErrors.confirmPassword) {
                                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                              }
                            }}
                            error={fieldErrors.confirmPassword}
                            leftIcon={<Lock className="h-4 w-4 text-pink-400" />}
                            className="bg-[#050814] border-purple-500/30 text-white placeholder:text-slate-500 focus:border-pink-400"
                            required
                          />
                        </div>
                      </div>

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        isLoading={isCreatingOverlay}
                        className="w-full font-mono uppercase tracking-widest bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 shadow-[0_0_30px_-4px_rgba(236,72,153,0.5)] hover:shadow-[0_0_40px_-2px_rgba(168,85,247,0.75)]"
                      >
                        Create Account
                      </Button>
                    </form>

                    <div className="pt-3 border-t border-purple-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={handleSwapBackToEmail}
                        className="hover:text-cyan-300 transition-colors font-mono"
                      >
                        &larr; Change Email
                      </button>
                      <Link to="/login" className="hover:text-cyan-300 transition-colors">
                        Already registered? Sign in
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* ================= BACK SLOT (180° & 540°): EMAIL or INTERESTS ================= */}
              <div
                className={`col-start-1 row-start-1 backface-hidden rotate-y-180 rounded-3xl p-[1.5px] transition-colors duration-300 ${
                  backFace === 'email'
                    ? 'bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-500 shadow-[0_0_50px_-10px_rgba(34,211,238,0.45)]'
                    : 'bg-gradient-to-tr from-fuchsia-500 via-cyan-400 to-emerald-400 shadow-[0_0_50px_-10px_rgba(192,132,252,0.5)]'
                } ${isFrontVisible ? 'pointer-events-none' : ''}`}
              >
                {backFace === 'email' ? (
                  /* --- STEP 2: EMAIL + SWAP (matches Login front face!) --- */
                  <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-5 sm:space-y-6">
                    <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
                      <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-cyber-shimmer" />
                    </div>

                    {/* Top Locked Username Bar + Swap Back */}
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-teal-400 shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white truncate">
                          @{username.trim() || 'alias'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleSwapBackToUsername}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-400/30 bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] font-bold text-teal-300 hover:text-white hover:border-cyan-400 transition-colors shrink-0"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        <span>Swap</span>
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300 mb-2">
                          <span>02 // IDENTITY NODE</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                          Enter your email
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          Bind your email address, then swap to secure your vault key.
                        </p>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                        <Mail className="h-5 w-5" />
                      </div>
                    </div>

                    <form onSubmit={handleSwapToPassword} className="space-y-5" noValidate>
                      <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-cyan-500/70 via-indigo-500/70 to-purple-500/70 shadow-[0_0_25px_-5px_rgba(6,182,212,0.4)]">
                        <div className="relative rounded-[15px] bg-[#0a1022] p-3.5 overflow-hidden">
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent animate-cyber-shimmer" />
                          <Input
                            ref={emailInputRef}
                            label="Email Address"
                            labelClassName="text-cyan-200 font-mono uppercase tracking-wider text-[11px]"
                            type="email"
                            autoComplete="email"
                            placeholder="alice@example.com"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setTypingPulse((p) => p + 1);
                              if (fieldErrors.email) setFieldErrors({});
                            }}
                            error={fieldErrors.email}
                            leftIcon={<Mail className="h-4 w-4 text-cyan-400" />}
                            className="bg-[#050814] border-cyan-500/30 text-white placeholder:text-slate-500 focus:border-cyan-400"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 p-[1px] shadow-[0_0_30px_-4px_rgba(34,211,238,0.55)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_40px_-2px_rgba(99,102,241,0.75)] active:scale-[0.98]"
                      >
                        <div className="relative flex items-center justify-center gap-2.5 rounded-[15px] bg-[#080e20]/75 px-5 py-3.5 font-mono text-sm font-bold uppercase tracking-widest text-white transition-colors group-hover:bg-transparent">
                          <span>Swap</span>
                          <ArrowLeftRight className="h-4 w-4 text-cyan-300 transition-transform duration-500 group-hover:rotate-180 group-hover:text-white" />
                        </div>
                      </button>
                    </form>

                    <div className="pt-4 border-t border-cyan-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={handleSwapBackToUsername}
                        className="hover:text-cyan-300 transition-colors font-mono"
                      >
                        &larr; Change Username
                      </button>
                      <Link to="/login" className="hover:text-cyan-300 transition-colors">
                        Sign in instead
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* --- STEP 4: INTEREST CALIBRATION BEFORE ENTERING WEBSITE --- */
                  <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-4 sm:space-y-5">
                    {isEnteringOverlay && (
                      <div className="pointer-events-none absolute inset-0 z-20 bg-[#050916]/92 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                        <div className="pointer-events-none absolute left-0 right-0 h-[2px] bg-emerald-400 shadow-[0_0_20px_4px_rgba(16,185,129,0.9)] animate-cyber-scan" />
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/20 text-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.6)]">
                          <CheckCircle2 className="h-8 w-8" />
                        </div>
                        <h3 className="mt-3 font-mono text-base font-extrabold tracking-widest uppercase text-emerald-400">
                          Portal Unlocked
                        </h3>
                        <p className="mt-1 font-mono text-xs text-slate-300">
                          Entering SkillSwap Website...
                        </p>
                      </div>
                    )}

                    <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
                      <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent animate-cyber-shimmer" />
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/10 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-fuchsia-300 mb-2">
                          <span>04 // SKILL INTERESTS</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                          What are your interests?
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          Pick topics you want to learn or trade before entering SkillSwap.
                        </p>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-300 shrink-0">
                        <Sparkles className="h-5 w-5" />
                      </div>
                    </div>

                    {/* Interactive Multi-Select Interest Grid */}
                    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2 max-h-52 sm:max-h-56 overflow-y-auto pr-1 no-scrollbar">
                      {interestOptions.map((topic) => {
                        const selected = selectedInterests.includes(topic);
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => toggleInterest(topic)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                              selected
                                ? 'border-cyan-400 bg-gradient-to-r from-cyan-500/20 to-fuchsia-500/20 text-white shadow-[0_0_18px_-4px_rgba(34,211,238,0.6)]'
                                : 'border-slate-700/80 bg-[#0a1022]/90 text-slate-300 hover:border-cyan-500/50 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{topic}</span>
                            {selected && <Check className="h-3.5 w-3.5 text-cyan-300 shrink-0" />}
                          </button>
                        );
                      })}
                      {selectedInterests
                        .filter((item) => !interestOptions.includes(item))
                        .map((custom) => (
                          <button
                            key={custom}
                            type="button"
                            onClick={() => toggleInterest(custom)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400 bg-emerald-500/15 px-3 py-2.5 text-left text-xs font-semibold text-white shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]"
                          >
                            <span className="truncate">{custom}</span>
                            <Check className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                          </button>
                        ))}
                    </div>

                    {/* Optional Custom Interest Input */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customInterest}
                        onChange={(e) => setCustomInterest(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomInterest();
                          }
                        }}
                        placeholder="Add custom interest (e.g. Sketching)"
                        maxLength={40}
                        className="min-w-0 flex-1 rounded-xl border border-cyan-500/30 bg-[#050814] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomInterest}
                        aria-label="Add custom interest"
                        className="inline-flex items-center gap-1 shrink-0 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-mono font-bold text-cyan-300 hover:bg-cyan-500/25 hover:text-white transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </button>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleEnterWebsite(false)}
                        disabled={isEnteringOverlay}
                        className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-fuchsia-500 via-cyan-500 to-emerald-500 p-[1px] shadow-[0_0_30px_-4px_rgba(192,132,252,0.55)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_40px_-2px_rgba(34,211,238,0.75)] active:scale-[0.98]"
                      >
                        <div className="relative flex items-center justify-center gap-2.5 rounded-[15px] bg-[#080e20]/70 px-5 py-3.5 font-mono text-sm font-bold uppercase tracking-widest text-white transition-colors group-hover:bg-transparent">
                          <span>
                            Enter SkillSwap
                            {selectedInterests.length > 0 ? ` (${selectedInterests.length})` : ''}
                          </span>
                          <Sparkles className="h-4 w-4 text-cyan-300 group-hover:text-white" />
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleEnterWebsite(true)}
                        disabled={isEnteringOverlay}
                        className="w-full py-1.5 text-center font-mono text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
                      >
                        Skip for now &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
