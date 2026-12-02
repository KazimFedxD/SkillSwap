import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeftRight,
  Compass,
  Sparkles,
  ShieldCheck,
  Coins,
  Flame,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';

export function LandingPage() {
  const { status, user } = useAuth();
  const isAuthenticated = status === 'authenticated';

  return (
    <div>
      <header className="public-topbar">
        <div className="container public-topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-glyph" aria-hidden="true">
              <ArrowLeftRight size={16} />
            </span>
            SkillSwap
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <ThemeToggle />
            <Link to="/skills" className="btn btn-ghost btn-sm">
              <Compass size={15} />
              Browse Skills
            </Link>
            {isAuthenticated ? (
              <>
                <span
                  className="font-mono"
                  style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}
                >
                  Signed in as <strong>{user?.username}</strong>
                </span>
                <Link to="/app" className="btn btn-primary btn-sm">
                  Open Workspace
                  <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Join the Guild
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        <section className="landing-hero">
          <div className="reveal" style={{ '--delay': '0ms' } as React.CSSProperties}>
            <span className="stamp stamp-terracotta">
              <Flame size={13} />
              Peer-to-Peer Skill &amp; Favor Economy
            </span>

            <h1 className="hero-title">
              Trade <em>craft, not cash</em> with makers who build.
            </h1>

            <p className="hero-lead">
              Exchange programming, UI design, tutoring, and creative work one-to-one—or
              spend AI-valued Favor Points to commission help from anyone in the
              community while building a verified Proof-of-Work portfolio.
            </p>

            <div className="hero-actions">
              {isAuthenticated ? (
                <>
                  <Link to="/app" className="btn btn-primary">
                    Continue to Ledger ({user?.username})
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/app/skills" className="btn btn-ghost">
                    <Compass size={16} />
                    Open Marketplace
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary">
                    Create Member Account
                    <ArrowRight size={17} />
                  </Link>
                  <Link to="/skills" className="btn btn-ghost">
                    <Compass size={16} />
                    Browse Skills
                  </Link>
                </>
              )}
            </div>

            <div className="hero-footnote font-mono">
              <span>01 / DIRECT BARTER</span>
              <span>02 / 2X FAVOR PAYOUTS</span>
              <span>03 / VERIFIED PROOF LINKS</span>
            </div>
          </div>

          <div
            className="ticket-card reveal"
            style={{ '--delay': '110ms' } as React.CSSProperties}
            aria-label="Sample SkillSwap exchange ledger ticket"
          >
            <div className="ticket-header">
              <span>SPECIMEN TICKET • #SWP-0204</span>
              <span style={{ color: '#8de0bc' }}>MUTUAL VERIFIED</span>
            </div>

            <div className="ticket-body">
              <div className="swap-party">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="stamp stamp-terracotta">Offered • Programming</span>
                  <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    Proficiency 4.5 / 5
                  </span>
                </div>
                <div className="swap-party-title">
                  ASP.NET Core JWT &amp; EF Core API Review
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Architecture audit, LINQ query tuning, and clean DTO contracts.
                </div>
              </div>

              <div className="swap-connector" aria-hidden="true">
                <span className="swap-connector-pill">
                  <ArrowLeftRight size={13} />
                  1 : 1 DIRECT SKILL SWAP
                </span>
              </div>

              <div className="swap-party">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="stamp stamp-forest">Wanted • Design</span>
                  <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    Figma Deliverable
                  </span>
                </div>
                <div className="swap-party-title">
                  Editorial Brand Kit &amp; Component Sheet
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Typography pairing, responsive layout tokens, and interactive prototype.
                </div>
              </div>

              <div className="ticket-perforation" />

              <div className="valuation-box">
                <div>
                  <div className="eyebrow" style={{ color: 'var(--ochre)' }}>
                    <Sparkles size={13} />
                    AI Complexity Valuation
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                    Balanced multi-hour engineering &amp; design deliverables.
                  </div>
                </div>
                <div
                  className="font-display"
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  7 <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>/ 10 pts</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pillars-section">
          <div
            className="pillars-grid reveal"
            style={{ '--delay': '190ms' } as React.CSSProperties}
          >
            <article className="pillar-cell">
              <span className="stamp stamp-ochre">
                <Sparkles size={13} />
                Fair Valuation
              </span>
              <h3>AI-Evaluated Complexity</h3>
              <p>
                Proposed swaps and favor requests receive an objective 1–10 complexity
                score and rationale so students and freelancers trade on fair terms.
              </p>
            </article>

            <article className="pillar-cell">
              <span className="stamp stamp-terracotta">
                <Coins size={13} />
                Favor Economy
              </span>
              <h3>2x Favor Incentive</h3>
              <p>
                No direct skill match? Spend Favor Wallet points to request help. The
                completing contributor earns <strong>2x the points</strong> plus
                permanent Reputation.
              </p>
            </article>

            <article className="pillar-cell">
              <span className="stamp stamp-forest">
                <ShieldCheck size={13} />
                Proof of Work
              </span>
              <h3>Auto-Minted Portfolio</h3>
              <p>
                Points unlock only when a verifiable GitHub, Figma, or deliverable link
                is confirmed—automatically building your public Verified Portfolio.
              </p>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
