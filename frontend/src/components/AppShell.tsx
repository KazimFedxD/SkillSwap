import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  LayoutDashboard,
  Compass,
  Repeat,
  Trophy,
  Award,
  Shield,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';

const NAV_ITEMS: Array<{
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  badge?: string;
}> = [
  { to: '/app', label: 'Ledger Overview', icon: LayoutDashboard, end: true },
  { to: '/app/skills', label: 'Skill Marketplace', icon: Compass },
  { to: '/app/exchanges', label: 'Skill Exchanges', icon: Repeat },
  { to: '/app/leaderboard', label: 'Leaderboard', icon: Trophy, badge: 'Phase 5' },
  { to: '/app/portfolio', label: 'Verified Portfolio', icon: Award, badge: 'Phase 5' },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/login', { replace: true });
    logout();
  };

  const initial = (user?.username?.[0] || user?.email?.[0] || 'S').toUpperCase();

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="container app-header-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <Link to="/app" className="brand-mark">
              <span className="brand-glyph" aria-hidden="true">
                <ArrowLeftRight size={16} />
              </span>
              SkillSwap
            </Link>
            <span className="stamp stamp-forest">Member Pass Active</span>
          </div>

          <div className="user-cluster">
            <ThemeToggle />
            <div className="user-pill">
              <span className="user-avatar" aria-hidden="true">
                {initial}
              </span>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                  {user?.username}
                </div>
                <div
                  className="font-mono"
                  style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}
                >
                  {user?.role} • {user?.email}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ghost btn-sm"
              title="Sign out of SkillSwap"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>

        <nav className="app-nav-bar" aria-label="Workspace sections">
          <div className="container app-nav-list">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `app-nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={15} />
                {label}
                {badge && <span className="nav-soon-dot">{badge}</span>}
              </NavLink>
            ))}
            {user?.role === 'Admin' && (
              <Link to="/admin/categories" className="app-nav-link app-nav-admin">
                <Shield size={15} />
                Categories
                <span className="nav-admin-dot">Admin</span>
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="dashboard-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
