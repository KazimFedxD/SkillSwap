import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  RefreshCw,
  ShieldCheck,
  Shield,
  KeyRound,
  Coins,
  Trophy,
  Compass,
  Repeat,
  Award,
  Sparkles,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, ApiRequestError } from '../lib/api';

const SECTION_BLUEPRINTS: Record<
  string,
  {
    stamp: string;
    title: string;
    summary: string;
    endpoints: string[];
  }
> = {
  exchanges: {
    stamp: 'Phase 2–4 • Upcoming',
    title: 'Direct Swaps & 2x Favor Requests',
    summary:
      'Propose 1:1 skill trades or spend Favor Wallet points with AI 1–10 task complexity valuation and Proof-of-Work verification.',
    endpoints: [
      'POST /api/exchange/valuate (AI 1–10 scorer)',
      'POST /api/exchange (Swap or 2x Favor)',
      'POST /api/exchange/{id}/proof',
    ],
  },
  leaderboard: {
    stamp: 'Phase 5 • Upcoming',
    title: 'Community Reputation Leaderboard',
    summary:
      'LINQ-ranked contributors ordered by lifetime Reputation Score, completed exchanges, and primary craft.',
    endpoints: ['GET /api/leaderboard'],
  },
  portfolio: {
    stamp: 'Phase 5 • Upcoming',
    title: 'Auto-Generated Verified Portfolio',
    summary:
      'Every mutually verified exchange with approved GitHub, Figma, or deliverable proof links appears here automatically.',
    endpoints: ['GET /api/portfolio/{username}'],
  },
};

export function ModulePlaceholderPage() {
  const { section = 'exchanges' } = useParams<{ section: string }>();
  const meta = SECTION_BLUEPRINTS[section] ?? SECTION_BLUEPRINTS.exchanges;

  return (
    <div className="ledger-card panel-card reveal" style={{ maxWidth: 760 }}>
      <span className="stamp stamp-ochre">
        <Sparkles size={13} />
        {meta.stamp}
      </span>
      <h1 className="welcome-title" style={{ marginTop: '0.75rem' }}>
        {meta.title}
      </h1>
      <p style={{ color: 'var(--ink-secondary)', maxWidth: '62ch', margin: '0.5rem 0 1.35rem' }}>
        {meta.summary}
      </p>

      <div className="kv-table">
        {meta.endpoints.map((ep) => (
          <div key={ep} className="kv-row">
            <span className="kv-key">Planned Contract</span>
            <span className="kv-val">{ep}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
        <Link to="/app" className="btn btn-ghost btn-sm">
          Back to Ledger Overview
        </Link>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user, serverVerifiedMessage, refreshSession, verifyServerSession } = useAuth();
  const [busyAction, setBusyAction] = useState<'verify' | 'refresh' | 'admin' | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null
  );

  const expiresFormatted = user?.exp
    ? new Date(user.exp * 1000).toLocaleString()
    : 'Session active';

  const handleVerifyAuth = async () => {
    setBusyAction('verify');
    setFeedback(null);
    try {
      const detail = await verifyServerSession();
      setFeedback({ tone: 'ok', text: `GET /api/auth/authorized → ${detail}` });
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Authorization check failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRefresh = async () => {
    setBusyAction('refresh');
    setFeedback(null);
    try {
      const ok = await refreshSession();
      setFeedback(
        ok
          ? {
              tone: 'ok',
              text: 'POST /api/auth/refresh → Rotated access & refresh tokens cleanly.',
            }
          : { tone: 'err', text: 'Refresh token expired or rejected.' }
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdminProbe = async () => {
    setBusyAction('admin');
    setFeedback(null);
    try {
      const res = await authApi.checkAdmin();
      setFeedback({ tone: 'ok', text: `GET /api/auth/admin → ${res.message}` });
    } catch (err) {
      const status = err instanceof ApiRequestError ? err.status : 403;
      setFeedback({
        tone: 'err',
        text:
          status === 403
            ? `GET /api/auth/admin → 403 Forbidden (Role "${user?.role}" is non-admin, role guard working!)`
            : err instanceof Error
              ? err.message
              : 'Admin check failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div>
      <div className="welcome-banner reveal">
        <div>
          <span className="eyebrow">Authenticated Member Workspace</span>
          <h1 className="welcome-title">
            Good to see you, <span className="font-display">{user?.username}</span>.
          </h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Your JWT session is wired to the ASP.NET Core API—Skill Marketplace and
            category listings are live.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          {user?.role === 'Admin' && (
            <Link to="/admin/categories" className="btn btn-ghost">
              <Shield size={16} />
              Admin Categories
            </Link>
          )}
          <Link to="/app/exchanges" className="btn btn-primary">
            <Repeat size={16} />
            Open Exchanges
          </Link>
          <Link to="/app/skills" className="btn btn-ink">
            <Compass size={16} />
            Open Skill Marketplace
          </Link>
        </div>
      </div>

      <section
        className="stats-grid reveal"
        style={{ '--delay': '80ms' } as React.CSSProperties}
        aria-label="Member ledger balances"
      >
        <article className="ledger-card stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Favor Wallet</span>
            <span className="stamp stamp-terracotta">
              <Coins size={12} />
              Spendable
            </span>
          </div>
          <div className="stat-value">0 pts</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Spend to request 2x-incentive favors (syncs in Phase 3).
          </div>
        </article>

        <article className="ledger-card stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Lifetime Reputation</span>
            <span className="stamp stamp-ochre">
              <Trophy size={12} />
              Never Decays
            </span>
          </div>
          <div className="stat-value">0 rep</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Earned from verified Proof-of-Work completions.
          </div>
        </article>

        <article className="ledger-card stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Auth Guard Status</span>
            <span className="stamp stamp-forest">
              <ShieldCheck size={12} />
              Verified
            </span>
          </div>
          <div className="stat-value" style={{ fontSize: '1.55rem', marginTop: '0.8rem' }}>
            {user?.role} Pass #{user?.id || '—'}
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Bearer JWT + 7-day rotating refresh token active.
          </div>
        </article>
      </section>

      <div
        className="workspace-grid reveal"
        style={{ '--delay': '150ms' } as React.CSSProperties}
      >
        <section className="ledger-card panel-card">
          <span className="eyebrow">
            <KeyRound size={14} />
            Live ASP.NET Auth Diagnostics
          </span>
          <h2 className="panel-title">Session &amp; Claim Inspector</h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
            Decoded directly from your live HS512 JWT and verified against{' '}
            <code className="font-mono">AuthController</code>.
          </p>

          <div className="kv-table">
            <div className="kv-row">
              <span className="kv-key">Claim: NameIdentifier</span>
              <span className="kv-val">{user?.id || '—'}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Claim: Name</span>
              <span className="kv-val">{user?.username}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Claim: Email</span>
              <span className="kv-val">{user?.email}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Claim: Role</span>
              <span className="kv-val">{user?.role}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">JWT Expires</span>
              <span className="kv-val">{expiresFormatted}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Server Handshake</span>
              <span className="kv-val" style={{ color: 'var(--forest)' }}>
                {serverVerifiedMessage ?? 'Ready to verify'}
              </span>
            </div>
          </div>

          {feedback && (
            <div
              className={`alert ${feedback.tone === 'ok' ? 'alert-success' : 'alert-error'}`}
              role="status"
            >
              {feedback.tone === 'ok' ? (
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <span className="font-mono" style={{ fontSize: '0.8rem' }}>
                {feedback.text}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleVerifyAuth}
              disabled={busyAction !== null}
            >
              <ShieldCheck size={15} />
              {busyAction === 'verify' ? 'Checking…' : 'Ping /api/auth/authorized'}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRefresh}
              disabled={busyAction !== null}
            >
              <RefreshCw size={15} className={busyAction === 'refresh' ? 'spin' : ''} />
              {busyAction === 'refresh' ? 'Rotating…' : 'Rotate Refresh Token'}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleAdminProbe}
              disabled={busyAction !== null}
            >
              <Lock size={15} />
              {busyAction === 'admin' ? 'Testing…' : 'Test /api/auth/admin'}
            </button>
          </div>
        </section>

        <section className="subtle-card panel-card">
          <span className="eyebrow">Next Modules Ready to Wire</span>
          <h2 className="panel-title">SkillSwap Build Roadmap</h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
            Shell routes and DTO types (<code className="font-mono">SkillItem</code>,{' '}
            <code className="font-mono">ListingType</code>) are already in place for your
            upcoming C# services.
          </p>

          <div className="roadmap-list">
            <Link to="/app/skills" className="roadmap-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <Compass size={17} style={{ color: 'var(--forest)' }} />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                    Skill Marketplace
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    Search, filter, publish, edit &amp; delete Offered / Wanted skills
                  </span>
                </div>
              </div>
              <span className="stamp stamp-forest">Live</span>
            </Link>

            {user?.role === 'Admin' && (
              <Link to="/admin/categories" className="roadmap-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <Shield size={17} style={{ color: 'var(--ochre)' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                      Category Management Console
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      Admin-only CRUD for marketplace categories
                    </span>
                  </div>
                </div>
                <span className="stamp stamp-ochre">Admin</span>
              </Link>
            )}

            <Link to="/app/exchanges" className="roadmap-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <Repeat size={17} style={{ color: 'var(--forest)' }} />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                    Skill Exchanges &amp; Counter-Offers
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    Multi-deliverable swap proposals, counter-offers &amp; barter agreements
                  </span>
                </div>
              </div>
              <span className="stamp stamp-forest">Live</span>
            </Link>

            <Link to="/app/portfolio" className="roadmap-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <Award size={17} style={{ color: 'var(--forest)' }} />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                    Leaderboard &amp; Verified Portfolio
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                    Proof-of-Work links &amp; LINQ community rankings
                  </span>
                </div>
              </div>
              <span className="stamp stamp-ink">Phase 5</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
