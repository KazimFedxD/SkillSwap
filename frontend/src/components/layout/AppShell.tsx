import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  HandCoins,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Shield,
  Sun,
  Trophy,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';
import { DualBalanceHud } from './DualBalanceHud';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Compass;
  authOnly?: boolean;
  adminOnly?: boolean;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Discover',
    items: [
      { to: '/marketplace', label: 'Marketplace', icon: Compass },
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    ],
  },
  {
    heading: 'Workspace',
    items: [
      { to: '/exchanges', label: 'Exchanges', icon: ArrowLeftRight, authOnly: true },
      { to: '/favours', label: 'Favours', icon: HandCoins, authOnly: true },
    ],
  },
  {
    heading: 'Account',
    items: [{ to: '/profile', label: 'My Profile & Portfolio', icon: User, authOnly: true }],
  },
  {
    heading: 'Admin',
    items: [{ to: '/admin/categories', label: 'Categories', icon: FolderKanban, adminOnly: true }],
  },
];

function getPageBreadcrumb(pathname: string): { section: string; title: string } {
  if (pathname.startsWith('/marketplace')) return { section: 'Discover', title: 'Skill Marketplace' };
  if (pathname.startsWith('/skills/')) return { section: 'Discover', title: 'Skill Detail' };
  if (pathname.startsWith('/leaderboard')) return { section: 'Discover', title: 'Community Leaderboard' };
  if (pathname.startsWith('/exchanges/')) return { section: 'Workspace', title: 'Exchange Workspace' };
  if (pathname.startsWith('/exchanges')) return { section: 'Workspace', title: 'Exchanges' };
  if (pathname.startsWith('/favours/')) return { section: 'Workspace', title: 'Favour Workspace' };
  if (pathname.startsWith('/favours')) return { section: 'Workspace', title: 'Favours & Escrow' };
  if (pathname.startsWith('/profile')) return { section: 'Account', title: 'My Profile & Portfolio' };
  if (pathname.startsWith('/users/')) return { section: 'Community', title: 'Member Profile' };
  if (pathname.startsWith('/admin/categories')) return { section: 'Admin', title: 'Category Manager' };
  return { section: 'SkillSwap', title: 'Workspace' };
}

export interface AppShellProps {
  onOpenCreateSkill?: () => void;
}

export function AppShell({ onOpenCreateSkill }: AppShellProps) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { preference, cycleTheme } = useTheme();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const breadcrumb = getPageBreadcrumb(location.pathname);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  const handleGlobalSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await queryClient.invalidateQueries();
      toast.success('Synced with SkillSwap server');
    } finally {
      setTimeout(() => setSyncing(false), 350);
    }
  };

  const handleListSkillClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (onOpenCreateSkill) {
      onOpenCreateSkill();
    } else {
      navigate('/marketplace?createSkill=1');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out cleanly');
    navigate('/login');
  };

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.adminOnly) return isAdmin;
      if (item.authOnly) return isAuthenticated;
      return true;
    }),
  })).filter((g) => g.items.length > 0);

  const ThemeIcon = preference === 'dark' ? Moon : preference === 'light' ? Sun : Monitor;

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div
        className={`flex h-14 items-center border-b border-line px-3.5 ${
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link
          to={isAuthenticated ? '/marketplace' : '/'}
          className="flex items-center gap-2.5 min-w-0 group"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center relative rounded-md bg-slate-950 text-[#f6f2ea] dark:bg-[#f3ede2] dark:text-slate-950 after:absolute after:-top-1 after:-right-1 after:h-2.5 after:w-2.5 after:rounded-full after:bg-indigo-600 after:border-2 after:border-canvas">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <span className="block font-display text-base font-semibold tracking-tight text-ink leading-none">
                SkillSwap
              </span>
              <span className="block text-[10px] font-medium text-ink-muted mt-0.5">
                Peer Skill Ledger
              </span>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-ink-muted hover:text-ink hover:bg-subtle"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.heading}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {group.heading}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                          collapsed && !isMobile ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-slate-950 text-[#f6f2ea] shadow-sm dark:bg-[#f3ede2] dark:text-slate-950'
                            : 'text-ink-secondary hover:text-ink hover:bg-subtle'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {isAuthenticated && user ? (
        <div className="border-t border-line p-3">
          {!collapsed || isMobile ? (
            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-subtle transition-colors"
            >
              <Avatar name={user.username} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-ink truncate">@{user.username}</p>
                  {isAdmin && (
                    <Shield
                      className="h-3 w-3 text-indigo-600 dark:text-indigo-400 shrink-0"
                      aria-label="Admin"
                    />
                  )}
                </div>
                <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
              </div>
            </Link>
          ) : (
            <Link
              to="/profile"
              title={`@${user.username}`}
              className="flex items-center justify-center rounded-lg p-1 hover:bg-subtle"
            >
              <Avatar name={user.username} size="sm" />
            </Link>
          )}
        </div>
      ) : (
        (!collapsed || isMobile) && (
          <div className="border-t border-line p-3 space-y-2">
            <p className="text-[11px] text-ink-muted leading-snug">
              Join SkillSwap to barter skills, earn FavourPoints, and build an AI-verified portfolio.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <Button size="sm" variant="outline" onClick={() => navigate('/login')}>
                Log in
              </Button>
              <Button size="sm" variant="primary" onClick={() => navigate('/register')}>
                Sign up
              </Button>
            </div>
          </div>
        )
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r-[1.5px] border-line-strong bg-canvas transition-all duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-60'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-canvas border-r-[1.5px] border-line-strong shadow-modal">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-60'
        }`}
      >
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b-[1.5px] border-line-strong bg-canvas/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-1.5 text-ink-secondary hover:text-ink hover:bg-subtle"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm">
              <span className="hidden sm:inline text-ink-muted">{breadcrumb.section}</span>
              <span className="hidden sm:inline text-ink-muted/60">/</span>
              <h1 className="font-semibold text-ink tracking-tight truncate">{breadcrumb.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {isAuthenticated && user && (
              <div className="hidden md:block">
                <DualBalanceHud
                  favourPoints={user.favourPoints}
                  reputationScore={user.reputationScore}
                />
              </div>
            )}

            <Tooltip content="Sync latest balances & updates from server">
              <button
                type="button"
                onClick={handleGlobalSync}
                aria-label="Sync data from server"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </Tooltip>

            <Tooltip content={`Theme: ${preference} (click to switch)`}>
              <button
                type="button"
                onClick={cycleTheme}
                aria-label={`Switch theme (current: ${preference})`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
              >
                <ThemeIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>

            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleListSkillClick}
              className="hidden sm:inline-flex"
            >
              List Skill
            </Button>

            {isAuthenticated && user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-full p-0.5 pr-2 border border-line bg-surface hover:bg-subtle transition-colors"
                >
                  <Avatar name={user.username} size="sm" />
                  <span className="hidden sm:inline text-xs font-semibold text-ink max-w-[100px] truncate">
                    {user.username}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-modal z-40">
                    <div className="px-2.5 py-2 border-b border-line mb-1">
                      <p className="text-xs font-semibold text-ink truncate">@{user.username}</p>
                      <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
                      <div className="mt-2 md:hidden">
                        <DualBalanceHud
                          favourPoints={user.favourPoints}
                          reputationScore={user.reputationScore}
                          compact
                        />
                      </div>
                    </div>
                    <Link
                      to="/profile"
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle"
                    >
                      <User className="h-3.5 w-3.5" />
                      My Profile & Portfolio
                    </Link>
                    <Link
                      to={`/users/${user.id}`}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      View Public Profile
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin/categories"
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-subtle"
                      >
                        <FolderKanban className="h-3.5 w-3.5" />
                        Admin Categories
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => navigate('/login')}>
                  Log in
                </Button>
                <Button size="sm" variant="primary" onClick={() => navigate('/register')}>
                  Get Started
                </Button>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Dual Balance Strip */}
        {isAuthenticated && user && (
          <div className="md:hidden flex items-center justify-between gap-2 border-b border-line bg-surface/80 px-4 py-2">
            <DualBalanceHud
              favourPoints={user.favourPoints}
              reputationScore={user.reputationScore}
              compact
            />
            <Button
              size="xs"
              variant="primary"
              leftIcon={<Plus className="h-3 w-3" />}
              onClick={handleListSkillClick}
            >
              List Skill
            </Button>
          </div>
        )}

        {/* Page Outlet */}
        <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
