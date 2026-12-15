import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Coins,
  Cpu,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuthPortal3D, type AuthFocusState } from '../components/3d/AuthPortal3D';
import { Button, Input, SkillSwapLogo } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../utils/errors';
import { soundFX } from '../utils/soundEffects';
import { validateEmail } from '../utils/validation';

type LoginStep = 'email' | 'password' | 'checking' | 'granted';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [typingPulse, setTypingPulse] = useState(0);
  const [checkStage, setCheckStage] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const isSwapped = step !== 'email';
  const isChecking = step === 'checking' || step === 'granted';

  const focusedField: AuthFocusState =
    step === 'email' ? 'email' : 'password';

  useEffect(() => {
    if (step === 'password') {
      const t = window.setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 380);
      return () => window.clearTimeout(t);
    }
    if (step === 'email') {
      const t = window.setTimeout(() => {
        emailInputRef.current?.focus();
      }, 380);
      return () => window.clearTimeout(t);
    }
  }, [step]);

  useEffect(() => {
    if (step !== 'checking') {
      setCheckStage(0);
      return;
    }
    const t1 = window.setTimeout(() => setCheckStage(1), 240);
    const t2 = window.setTimeout(() => setCheckStage(2), 520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [step]);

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
    setStep('password');
  };

  const handleSwapBackToEmail = () => {
    if (isChecking) return;
    setSubmitError(null);
    setFieldErrors({});
    soundFX.playHoverBlip();
    setStep('email');
  };

  const handleAuthenticate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!password) {
      setFieldErrors({ password: 'Password is required.' });
      return;
    }

    setFieldErrors({});
    setStep('checking');
    soundFX.playSelectPing();

    const startedAt = Date.now();
    try {
      const profile = await login({ email: email.trim(), password });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 750) {
        await new Promise((r) => setTimeout(r, 750 - elapsed));
      }

      setStep('granted');
      soundFX.playSwapSimulation();
      toast.success(`Access granted. Welcome back, @${profile.username}!`);

      await new Promise((r) => setTimeout(r, 420));
      const state = location.state as { from?: { pathname?: string; search?: string } } | null;
      const target = state?.from?.pathname
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/marketplace';
      navigate(target, { replace: true });
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 550) {
        await new Promise((r) => setTimeout(r, 550 - elapsed));
      }
      setStep('password');
      setSubmitError(extractErrorMessage(err, 'Invalid email or password.'));
    }
  };

  const checkMessages = [
    '01 // Locking encrypted handshake...',
    '02 // Checking identity & key matrix...',
    '03 // Verifying SkillSwap ledger session...',
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#040712] text-slate-100 selection:bg-cyan-500 selection:text-slate-950 relative overflow-hidden">
      {/* Global Cyber Background Grid + Neon Ambient Orbs */}
      <div className="pointer-events-none fixed inset-0 bg-grid-pattern opacity-45" />
      <div className="pointer-events-none fixed -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-indigo-600/20 blur-[110px]" />
      <div className="pointer-events-none fixed -bottom-32 -right-32 h-[480px] w-[480px] rounded-full bg-cyan-500/15 blur-[110px]" />

      {/* Left Brand & Interactive 3D Showcase */}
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
            isSubmitting={isChecking}
            hasError={Boolean(submitError)}
            typingPulse={typingPulse}
          />
        </div>

        <div className="relative z-10 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight leading-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-white to-indigo-300">
              Swap into your verified ledger.
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              Verify your email node, flip into encrypted key mode, and watch the cyber vault
              authenticate your SkillSwap session.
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

      {/* Right Cyber 3D Swap Login Stage */}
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
              isSubmitting={isChecking}
              hasError={Boolean(submitError)}
              typingPulse={typingPulse}
            />
          </div>

          {/* 3D Spinning Entrance + 3D Swap Card Container */}
          <div className="animate-cyber-spin-in perspective-1200">
            <div
              className={`relative grid preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                isSwapped ? 'rotate-y-180' : ''
              }`}
            >
              {/* ================= FRONT FACE: EMAIL + SWAP BUTTON ================= */}
              <div
                className={`col-start-1 row-start-1 backface-hidden rounded-3xl p-[1.5px] bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-500 shadow-[0_0_50px_-10px_rgba(34,211,238,0.45)] ${
                  isSwapped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-5 sm:space-y-6">
                  {/* Top cyber light sweep bar */}
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
                    <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-cyber-shimmer" />
                  </div>

                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300 mb-2">
                        <span>01 // IDENTITY NODE</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                        Sign in to SkillSwap
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        New here?{' '}
                        <Link
                          to="/register"
                          className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          Create an account
                        </Link>
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                      <Mail className="h-5 w-5" />
                    </div>
                  </div>

                  <form onSubmit={handleSwapToPassword} className="space-y-5" noValidate>
                    {/* Glowing Animated Cyber Email Box */}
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

                    {/* Interactive SWAP Button */}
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
                    <Link to="/" className="hover:text-cyan-300 transition-colors">
                      &larr; Back to Home
                    </Link>
                    <Link to="/marketplace" className="hover:text-cyan-300 transition-colors">
                      Browse without signing in
                    </Link>
                  </div>
                </div>
              </div>

              {/* ================= BACK FACE: PASSWORD + CHECKING SCANNER ================= */}
              <div
                className={`col-start-1 row-start-1 backface-hidden rotate-y-180 rounded-3xl p-[1.5px] transition-colors duration-300 ${
                  step === 'granted'
                    ? 'bg-gradient-to-tr from-emerald-400 via-cyan-400 to-emerald-500 shadow-[0_0_55px_-8px_rgba(16,185,129,0.65)]'
                    : submitError
                      ? 'bg-gradient-to-tr from-rose-500 via-orange-500 to-rose-600 shadow-[0_0_45px_-8px_rgba(244,63,94,0.5)]'
                      : 'bg-gradient-to-tr from-purple-500 via-pink-500 to-cyan-400 shadow-[0_0_50px_-10px_rgba(168,85,247,0.45)]'
                } ${!isSwapped ? 'pointer-events-none' : ''}`}
              >
                <div className="relative overflow-hidden rounded-[22px] bg-[#070b18]/95 backdrop-blur-2xl p-5 sm:p-8 space-y-4 sm:space-y-5">
                  {/* Cyber checking laser scan overlay */}
                  {isChecking && (
                    <div className="pointer-events-none absolute inset-0 z-20 bg-[#050916]/90 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                      {/* Sweeping horizontal laser scanline */}
                      <div
                        className={`pointer-events-none absolute left-0 right-0 h-[2px] animate-cyber-scan ${
                          step === 'granted'
                            ? 'bg-emerald-400 shadow-[0_0_20px_4px_rgba(16,185,129,0.9)]'
                            : 'bg-cyan-400 shadow-[0_0_20px_4px_rgba(34,211,238,0.9)]'
                        }`}
                      />

                      {step === 'granted' ? (
                        <div className="space-y-3 animate-fade-in">
                          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/20 text-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.6)]">
                            <CheckCircle2 className="h-8 w-8" />
                          </div>
                          <h3 className="font-mono text-lg font-extrabold tracking-widest uppercase text-emerald-400">
                            Access Granted
                          </h3>
                          <p className="font-mono text-xs text-slate-300">
                            Launching SkillSwap Marketplace...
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
                              Checking Credentials...
                            </h3>
                            <p className="mt-1.5 font-mono text-[11px] text-slate-300">
                              {checkMessages[checkStage] ?? checkMessages[0]}
                            </p>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-pink-500 transition-all duration-300"
                              style={{ width: `${(checkStage + 1) * 32}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Top Locked Email Bar + Swap Back Trigger */}
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-purple-500/30 bg-purple-500/10 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-cyan-400 shrink-0" />
                      <span className="font-mono text-xs font-semibold text-white truncate">
                        {email.trim() || 'user@skillswap.io'}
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
                      <span>02 // ACCESS KEY</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                      Enter your password
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Press Enter or authenticate to verify your identity.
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

                  <form onSubmit={handleAuthenticate} className="space-y-5" noValidate>
                    <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-purple-500/70 via-pink-500/70 to-cyan-500/70 shadow-[0_0_25px_-5px_rgba(168,85,247,0.4)]">
                      <div className="relative rounded-[15px] bg-[#0a1022] p-3.5 overflow-hidden">
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-pink-400/70 to-transparent animate-cyber-shimmer" />
                        <Input
                          ref={passwordInputRef}
                          label="Password"
                          labelClassName="text-purple-200 font-mono uppercase tracking-wider text-[11px]"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter your secret key"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setTypingPulse((p) => p + 1);
                            if (fieldErrors.password) setFieldErrors({});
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
                              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          }
                          className="bg-[#050814] border-purple-500/30 text-white placeholder:text-slate-500 focus:border-pink-400"
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={isChecking}
                      className="w-full font-mono uppercase tracking-widest bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 shadow-[0_0_30px_-4px_rgba(236,72,153,0.5)] hover:shadow-[0_0_40px_-2px_rgba(168,85,247,0.75)]"
                    >
                      Verify &amp; Enter
                    </Button>
                  </form>

                  <div className="pt-3 border-t border-purple-500/15 flex items-center justify-between text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={handleSwapBackToEmail}
                      className="hover:text-cyan-300 transition-colors font-mono"
                    >
                      &larr; Change Email
                    </button>
                    <Link to="/register" className="hover:text-cyan-300 transition-colors">
                      Create account
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
