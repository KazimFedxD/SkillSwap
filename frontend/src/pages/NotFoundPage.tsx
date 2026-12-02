import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Compass, FileQuestion } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';

export function NotFoundPage() {
  const { status } = useAuth();
  const isAuthenticated = status === 'authenticated';

  return (
    <div className="notfound-layout">
      <header className="public-topbar">
        <div className="container public-topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-glyph" aria-hidden="true">
              <ArrowLeftRight size={16} />
            </span>
            SkillSwap
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <ThemeToggle />
            <Link to="/skills" className="btn btn-ghost btn-sm">
              <Compass size={15} />
              Browse Skills
            </Link>
            {isAuthenticated ? (
              <Link to="/app" className="btn btn-primary btn-sm">
                Open Workspace
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="notfound-main">
        <div className="ledger-card notfound-card reveal">
          <span className="stamp stamp-ochre">
            <FileQuestion size={13} />
            HTTP 404 • Ledger Entry Missing
          </span>

          <div className="notfound-code font-display">404</div>

          <h1 className="notfound-title">Page not found</h1>
          <p className="notfound-copy">
            The page you requested does not exist in this SkillSwap ledger, or its
            address has moved.
          </p>

          <div className="notfound-actions">
            <Link to={isAuthenticated ? '/app' : '/'} className="btn btn-ink">
              <ArrowLeft size={16} />
              {isAuthenticated ? 'Back to Workspace' : 'Back to Home'}
            </Link>
            <Link to="/skills" className="btn btn-ghost">
              <Compass size={16} />
              Explore Skill Marketplace
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
