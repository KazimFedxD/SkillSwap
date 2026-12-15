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
  Sparkles,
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
import { SkillSwapLogo } from '../ui/SkillSwapLogo';
import { DualBalanceHud } from './DualBalanceHud';
import { Universe3DModal } from '../modals/Universe3DModal';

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
  const [universeOpen, setUniverseOpen] = useState(false);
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
          className="min-w-0"
        >
          <SkillSwapLogo size={32} showText={!collapsed || isMobile} />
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
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
                          collapsed && !isMobile ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 font-semibold -translate-y-px'
                            : 'text-ink-secondary hover:text-ink hover:bg-subtle/80 hover:translate-x-0.5'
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
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-line bg-surface/90 backdrop-blur-xl transition-all duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-64'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface border-r border-line shadow-2xl animate-page-enter">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-64'
        }`}
      >
        {/* Sticky Topbar (compact h-14 on mobile) */}
        <header className="sticky top-0 z-20 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3 border-b border-line bg-surface/85 backdrop-blur-xl px-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-ink-secondary hover:text-ink hover:bg-subtle shrink-0"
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
                className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </Tooltip>

            <Tooltip content={`Theme: ${preference} (click to switch)`}>
              <button
                type="button"
                onClick={cycleTheme}
                aria-label={`Switch theme (current: ${preference})`}
                className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
              >
                <ThemeIcon className="h-3.5 w-3.5" />
              </button>
            </Tooltip>

            <Tooltip content="Explore the 3D SkillSwap Galaxy & Barter Matrix">
              <button
                type="button"
                onClick={() => setUniverseOpen(true)}
                aria-label="Open 3D Universe Explorer"
                className="inline-flex items-center gap-1.5 h-9 sm:h-8 px-2.5 rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/15 via-purple-500/15 to-pink-500/15 text-indigo-600 dark:text-indigo-400 font-bold text-xs hover:border-indigo-500/60 hover:scale-105 active:scale-95 transition-all shadow-sm"
              >
                <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-spin" style={{ animationDuration: '4s' }} />
                <span className="hidden sm:inline">3D Nexus</span>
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
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-modal z-40 animate-page-enter">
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
                <Button size="sm" variant="ghost" onClick={() => navigate('/login')} className="px-2 sm:px-3">
                  Log in
                </Button>
                <Button size="sm" variant="primary" onClick={() => navigate('/register')} className="whitespace-nowrap">
                  Get Started
                </Button>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Non-Sticky Dual Balance Bar */}
        {isAuthenticated && user && (
          <div className="md:hidden flex items-center justify-between gap-2 border-b border-line bg-surface/65 px-3.5 py-2">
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

        {/* Page Outlet (bottom clearance for Mobile Thumb Bar) */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:py-6 pb-24 lg:pb-8 focus:outline-none"
        >
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Fixed Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-surface/92 backdrop-blur-xl pb-safe"
      >
        {isAuthenticated ? (
          <div className="grid grid-cols-5 items-center h-14 px-1">
            <NavLink
              to="/marketplace"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Compass className="h-5 w-5" />
              <span>Market</span>
            </NavLink>
            <NavLink
              to="/exchanges"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <ArrowLeftRight className="h-5 w-5" />
              <span>Swaps</span>
            </NavLink>
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={handleListSkillClick}
                aria-label="List a new skill"
                className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 active:scale-95 transition-transform"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            <NavLink
              to="/favours"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <HandCoins className="h-5 w-5" />
              <span>Favours</span>
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <User className="h-5 w-5" />
              <span>Profile</span>
            </NavLink>
          </div>
        ) : (
          <div className="grid grid-cols-4 items-center h-14 px-1">
            <NavLink
              to="/marketplace"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Compass className="h-5 w-5" />
              <span>Market</span>
            </NavLink>
            <NavLink
              to="/leaderboard"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Trophy className="h-5 w-5" />
              <span>Ranks</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setUniverseOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium text-indigo-600 dark:text-cyan-400"
            >
              <Sparkles className="h-5 w-5" />
              <span>3D Nexus</span>
            </button>
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 font-bold' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <User className="h-5 w-5" />
              <span>Sign In</span>
            </NavLink>
          </div>
        )}
      </nav>

      <Universe3DModal isOpen={universeOpen} onClose={() => setUniverseOpen(false)} />
    </div>
  );
}
