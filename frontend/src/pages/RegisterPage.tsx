import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../utils/errors';
import { validateEmail } from '../utils/validation';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors: Record<string, string> = {};
    const trimmedName = username.trim();
    if (!trimmedName) {
      errors.username = 'Username is required.';
    } else if (trimmedName.length > 50) {
      errors.username = 'Username must be 50 characters or fewer.';
    }

    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!validateEmail(email)) {
      errors.email = 'Enter a valid email address.';
    }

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
    setIsSubmitting(true);

    try {
      const result = await register({
        username: trimmedName,
        email: email.trim(),
        password,
      });

      if (result.autoLoggedIn) {
        toast.success(`Account created! Welcome to SkillSwap, @${trimmedName}.`);
        navigate('/marketplace', { replace: true });
      } else {
        toast.success('Account created! Please sign in with your credentials.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setSubmitError(extractErrorMessage(err, 'Could not create your account.'));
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
            Start building an AI-verified craft portfolio.
          </h1>
          <ul className="space-y-3 text-sm text-slate-300">
            {[
              'List skills you offer and skills you want to learn',
              'Swap deliverables directly or earn 1.5× FP & 2.0× REP providing Favours',
              'Every completed engagement adds verified proof & AI scores to your public profile',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Starts at 0 FP &amp; 0 REP &middot; Complete your first swap to unlock Favour funding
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
            <h2 className="text-2xl font-semibold tracking-tight text-ink">Create your account</h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Sign in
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
              label="Username"
              type="text"
              autoComplete="username"
              placeholder="alice_dev"
              maxLength={50}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={fieldErrors.username}
              hint={`${username.trim().length} / 50 characters`}
              leftIcon={<User className="h-4 w-4" />}
              required
            />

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
              autoComplete="new-password"
              placeholder="Create a strong password"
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

            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full mt-2"
            >
              Create Account
            </Button>
          </form>

          <div className="pt-4 border-t border-line flex items-center justify-between text-xs text-ink-muted">
            <Link to="/" className="hover:text-ink transition-colors">
              &larr; Back to Home
            </Link>
            <Link to="/leaderboard" className="hover:text-ink transition-colors">
              View Community Leaderboard
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
