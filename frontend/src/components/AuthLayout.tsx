import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Sparkles, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footerText: string;
  footerLinkLabel: string;
  footerLinkTo: string;
}

export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
  footerText,
  footerLinkLabel,
  footerLinkTo,
}: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div>
          <Link to="/" className="brand-mark" style={{ color: 'var(--aside-ink)' }}>
            <span className="brand-glyph" aria-hidden="true">
              <ArrowLeftRight size={16} />
            </span>
            SkillSwap
          </Link>

          <div style={{ marginTop: '2.75rem' }}>
            <span
              className="eyebrow"
              style={{ color: 'rgba(246, 242, 234, 0.7)' }}
            >
              Guild Exchange Ledger • CSC 113
            </span>
            <h1 className="auth-aside-title">
              An economy where <em>competence</em> is the currency.
            </h1>
            <p
              style={{
                color: 'rgba(246, 242, 234, 0.76)',
                maxWidth: '44ch',
                margin: 0,
                fontSize: '0.98rem',
              }}
            >
              Trade programming, design, writing, and tutoring directly—or spend
              Favor Points when schedules and skills don&apos;t pair one-to-one.
            </p>
          </div>

          <ul className="auth-ledger-list">
            <li className="auth-ledger-item">
              <Sparkles size={18} className="auth-ledger-icon" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.93rem' }}>
                  AI 1–10 Complexity Valuation
                </strong>
                <span style={{ fontSize: '0.84rem', color: 'rgba(246,242,234,0.72)' }}>
                  Every proposed swap or favor gets an objective effort score before
                  anyone commits.
                </span>
              </div>
            </li>
            <li className="auth-ledger-item">
              <ArrowLeftRight size={18} className="auth-ledger-icon" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.93rem' }}>
                  Dual-Balance Accounts &amp; 2x Favors
                </strong>
                <span style={{ fontSize: '0.84rem', color: 'rgba(246,242,234,0.72)' }}>
                  Spend Favor Wallet points without ever losing your lifetime
                  Reputation rank.
                </span>
              </div>
            </li>
            <li className="auth-ledger-item">
              <ShieldCheck size={18} className="auth-ledger-icon" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.93rem' }}>
                  Proof-of-Work Verified Portfolio
                </strong>
                <span style={{ fontSize: '0.84rem', color: 'rgba(246,242,234,0.72)' }}>
                  Approved GitHub, Figma, and deliverable links mint permanent
                  portfolio entries.
                </span>
              </div>
            </li>
          </ul>
        </div>

        <div
          className="font-mono"
          style={{
            fontSize: '0.73rem',
            color: 'rgba(246, 242, 234, 0.55)',
            marginTop: '2rem',
          }}
        >
          JWT + ROTATING REFRESH SESSION • ZERO-CASH BARTER PROTOCOL
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-topbar">
          <ThemeToggle />
        </div>
        <div className="ledger-card auth-card reveal">
          <div className="auth-card-header">
            <span className="eyebrow">{eyebrow}</span>
            <h2 className="auth-card-title">{title}</h2>
            <p className="auth-card-subtitle">{subtitle}</p>
          </div>

          {children}

          <div className="auth-switch">
            {footerText}{' '}
            <Link to={footerLinkTo}>{footerLinkLabel}</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
