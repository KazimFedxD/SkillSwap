import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Coins,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../utils/errors';
import { validateEmail } from '../utils/validation';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!validateEmail(email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const profile = await login({ email: email.trim(), password });
      toast.success(`Welcome back, @${profile.username}!`);
      const state = location.state as { from?: { pathname?: string; search?: string } } | null;
      const target = state?.from?.pathname
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/marketplace';
      navigate(target, { replace: true });
    } catch (err) {
      setSubmitError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-canvas text-ink">
      {/* Left Brand Showcase */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-slate-950 text-white p-10 relative overflow-hidden">
        <Link to="/" className="relative z-10 inline-flex items-center gap-2.5 w-fit">
          <div className="flex h-9 w-9 items-center justify-center relative rounded-md bg-[#f6f2ea] text-slate-950 after:absolute after:-top-1 after:-right-1 after:h-2.5 after:w-2.5 after:rounded-full after:bg-indigo-600 after:border-2 after:border-slate-950">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <span className="font-display text-xl font-semibold tracking-tight">SkillSwap</span>
        </Link>

        <div className="relative z-10 space-y-6">
          <h1 className="text-3xl font-semibold tracking-tight leading-tight">
            Pick up right where your trades left off.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            Track active Direct Exchanges, manage escrowed FavourPoints drafts, verify peer proof,
            and grow your AI-verified portfolio.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
              <Coins className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-white">Spendable FavourPoints Wallet</p>
                <p className="text-slate-400 mt-0.5">
                  Fund one-sided favours with automatic refunds if canceled or declined.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-white">Permanent Lifetime Reputation</p>
                <p className="text-slate-400 mt-0.5">
                  Spending FavourPoints never reduces your ReputationScore or Leaderboard rank.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          SkillSwap Peer Economy &middot; JWT + Automatic Refresh Rotation
        </p>
      </aside>

      {/* Right Auth Form */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-4 sm:px-8 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2 font-display font-semibold text-lg text-ink">
              <div className="flex h-8 w-8 items-center justify-center relative rounded-md bg-slate-950 text-[#f6f2ea] dark:bg-[#f3ede2] dark:text-slate-950 after:absolute after:-top-1 after:-right-1 after:h-2.5 after:w-2.5 after:rounded-full after:bg-indigo-600 after:border-2 after:border-canvas">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
              SkillSwap
            </Link>
            <Link to="/marketplace" className="text-xs font-medium text-indigo-600 hover:underline">
              Browse Marketplace
            </Link>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-ink">Sign in to your account</h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              New to SkillSwap?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Create an account
              </Link>
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="alice@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="p-1 text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full mt-2"
            >
              Sign in
            </Button>
          </form>

          <div className="pt-4 border-t border-line flex items-center justify-between text-xs text-ink-muted">
            <Link to="/" className="hover:text-ink transition-colors">
              &larr; Back to Home
            </Link>
            <Link to="/marketplace" className="hover:text-ink transition-colors">
              Browse without signing in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
