import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { ApiRequestError } from '../lib/api';

function computePasswordScore(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d|[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pwScore = computePasswordScore(password);
  const strengthLabel =
    pwScore === 0
      ? 'Min 6 chars'
      : pwScore <= 1
        ? 'Weak'
        : pwScore === 2
          ? 'Fair'
          : pwScore === 3
            ? 'Good'
            : 'Strong';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (cleanUsername.length < 2 || cleanUsername.length > 50) {
      setError('Username must be between 2 and 50 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const outcome = await register({
        username: cleanUsername,
        email: cleanEmail,
        password,
      });

      if (outcome.autoLoggedIn) {
        navigate('/app', { replace: true });
      } else {
        navigate('/login', {
          replace: true,
          state: {
            registeredEmail: outcome.email,
            notice: 'Account created! Sign in with your password to continue.',
          },
        });
      }
    } catch (err) {
      if (err instanceof ApiRequestError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Registration failed. Please check your details and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="New Member Registration"
      title="Join the SkillSwap Guild"
      subtitle="Mint your dual-balance profile to offer skills and request favors."
      footerText="Already registered?"
      footerLinkLabel="Sign in instead"
      footerLinkTo="/login"
    >
      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="register-username">Username</label>
            <span className="field-hint">{username.trim().length}/50</span>
          </div>
          <input
            id="register-username"
            type="text"
            className="input"
            placeholder="e.g. kazim_builds"
            autoComplete="username"
            maxLength={50}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="register-email">Email address</label>
          </div>
          <input
            id="register-email"
            type="email"
            className="input"
            placeholder="you@university.edu"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="register-password">Password</label>
            <span className="field-hint">{strengthLabel}</span>
          </div>
          <div className="input-wrap">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              className="input input-with-toggle"
              placeholder="Create a strong password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
            <button
              type="button"
              className="input-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <div className="strength-meter" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => {
              const active = pwScore >= step;
              const tone =
                pwScore <= 1
                  ? 'active-weak'
                  : pwScore <= 2
                    ? 'active-mid'
                    : 'active-strong';
              return (
                <span
                  key={step}
                  className={`strength-bar ${active ? tone : ''}`}
                />
              );
            })}
          </div>
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="register-confirm">Confirm password</label>
          </div>
          <input
            id="register-confirm"
            type={showPassword ? 'text' : 'password'}
            className="input"
            placeholder="Repeat your password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={submitting}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={submitting}
          style={{ marginTop: '0.35rem' }}
        >
          {submitting ? 'Creating member pass…' : 'Create Account & Enter'}
          {!submitting && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthLayout>
  );
}
