import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  FolderCheck,
  HandCoins,
  Maximize2,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { categoriesApi } from '../api/categories';
import { usersApi } from '../api/users';
import { Avatar, Badge, Button, Card, RatingStars, RevealOnScroll, Skeleton } from '../components/ui';
import { SkillSwapLogo } from '../components/ui/SkillSwapLogo';
import { SkillSwapNexus3D } from '../components/3d/SkillSwapNexus3D';
import { Universe3DModal } from '../components/modals/Universe3DModal';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../hooks/queryKeys';
import { formatPoints } from '../utils/format';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [universeModalOpen, setUniverseModalOpen] = useState(false);

  const leaderboardQuery = useQuery({
    queryKey: queryKeys.users.leaderboard({ limit: 3 }),
    queryFn: () => usersApi.getLeaderboard({ limit: 3 }),
  });

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: () => categoriesApi.list(),
  });

  const topContributors = leaderboardQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  return (
    <div className="min-h-screen bg-canvas text-ink selection:bg-indigo-500/20 selection:text-indigo-900 dark:selection:text-indigo-100 overflow-x-hidden">
      {/* Public SaaS Top Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-xl transition-colors">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <SkillSwapLogo size={34} showText={true} />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-ink-secondary">
            <Link to="/marketplace" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Marketplace
            </Link>
            <Link to="/leaderboard" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Leaderboard
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/exchanges" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Exchanges
                </Link>
                <Link to="/favours" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Favours
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {isAuthenticated && user ? (
              <Link to="/marketplace">
                <Button size="sm" variant="primary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  <span className="sm:hidden">Workspace</span>
                  <span className="hidden sm:inline">Open Workspace (@{user.username})</span>
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost" className="px-2 sm:px-3">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" variant="primary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Ambient Glows */}
      <section className="relative overflow-hidden border-b border-line bg-grid-pattern py-10 sm:py-20 lg:py-24">
        {/* Vibrant Ambient Glow Orbs */}
        <div className="absolute top-10 left-1/4 -translate-x-1/2 h-80 w-80 rounded-full bg-gradient-to-tr from-indigo-500/25 via-purple-500/20 to-pink-500/10 blur-3xl pointer-events-none animate-aurora-drift" />
        <div
          className="absolute top-20 right-10 h-96 w-96 rounded-full bg-gradient-to-bl from-cyan-500/20 via-emerald-500/15 to-indigo-500/20 blur-3xl pointer-events-none animate-aurora-drift"
          style={{ animationDelay: '-5s' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-indigo-700 dark:text-indigo-300 shadow-sm backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Next-Gen Skill Barter &amp; Dual-Currency Economy</span>
              </div>

              <h1 className="text-3xl xs:text-4xl sm:text-6xl font-extrabold tracking-tight text-ink leading-[1.08]">
                Trade real craft.
                <span className="block gradient-text mt-1">
                  Prove every outcome.
                </span>
              </h1>

              <p className="max-w-xl text-sm sm:text-lg text-ink-secondary leading-relaxed">
                Barter skills directly with peer creators or fund one-sided Favours from your{' '}
                <strong className="font-semibold text-amber-600 dark:text-amber-400">FavourPoints</strong> wallet.
                AI proof validation and mutual verification turn every completed trade into a permanent, verifiable{' '}
                <strong className="font-semibold text-emerald-600 dark:text-emerald-400">Verified Portfolio</strong>.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1 sm:pt-2">
                {isAuthenticated ? (
                  <>
                    <Link to="/marketplace" className="w-full sm:w-auto">
                      <Button size="lg" variant="primary" className="w-full sm:w-auto" leftIcon={<Compass className="h-4 w-4" />}>
                        Explore Marketplace
                      </Button>
                    </Link>
                    <Link to="/exchanges" className="w-full sm:w-auto">
                      <Button size="lg" variant="outline" className="w-full sm:w-auto" leftIcon={<ArrowLeftRight className="h-4 w-4" />}>
                        My Active Exchanges
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="w-full sm:w-auto">
                      <Button size="lg" variant="primary" className="w-full sm:w-auto" rightIcon={<ArrowRight className="h-4 w-4" />}>
                        Join the Network
                      </Button>
                    </Link>
                    <Link to="/marketplace" className="w-full sm:w-auto">
                      <Button size="lg" variant="outline" className="w-full sm:w-auto" leftIcon={<Compass className="h-4 w-4" />}>
                        Explore Marketplace
                      </Button>
                    </Link>
                  </>
                )}
                <Button
                  size="lg"
                  variant="secondary"
                  className="w-full sm:w-auto"
                  leftIcon={<Sparkles className="h-4 w-4 text-pink-500 animate-spin" style={{ animationDuration: '4s' }} />}
                  onClick={() => setUniverseModalOpen(true)}
                >
                  3D Nexus
                </Button>
              </div>

              {/* Live Category Chips from Backend */}
              <div className="pt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted mr-1">
                  Popular Categories:
                </span>
                {categoriesQuery.isLoading ? (
                  <>
                    <Skeleton className="h-7 w-24 rounded-full" />
                    <Skeleton className="h-7 w-20 rounded-full" />
                    <Skeleton className="h-7 w-24 rounded-full" />
                  </>
                ) : categories.length > 0 ? (
                  categories.slice(0, 6).map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 backdrop-blur-sm px-3 py-1 text-xs font-medium text-ink-secondary hover:border-indigo-500/50 hover:text-indigo-600 dark:hover:text-indigo-400 hover:shadow-sm transition-all duration-200"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/20 px-1.5 py-0.2 rounded-full">
                        {cat.skillCount}
                      </span>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-ink-muted">Browse skills in Marketplace</span>
                )}
              </div>
            </div>

            {/* 3D Interactive Nexus Viewport */}
            <div className="lg:col-span-6 relative group/nexus">
              <div className="pointer-events-none absolute -inset-3 rounded-[28px] bg-gradient-to-tr from-indigo-500/25 via-purple-500/20 to-cyan-500/25 blur-2xl opacity-75 group-hover/nexus:opacity-100 transition-opacity duration-500" />
              <div className="relative rounded-3xl p-1 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 shadow-2xl shadow-indigo-500/25 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/nexus:-translate-y-0.5">
                <div className="relative rounded-[22px] overflow-hidden bg-slate-950">
                  <SkillSwapNexus3D className="h-[360px] sm:h-[440px] lg:h-[490px]" />
                  <div className="absolute top-3.5 right-[5.5rem] z-20">
                    <button
                      type="button"
                      onClick={() => setUniverseModalOpen(true)}
                      title="Expand to Fullscreen 3D Universe"
                      className="flex items-center gap-1.5 rounded-full bg-slate-900/85 px-2.5 h-8 text-[11px] font-bold text-indigo-300 border border-indigo-500/40 hover:bg-indigo-600 hover:text-white transition-all shadow-md"
                    >
                      <Maximize2 className="h-3 w-3" />
                      <span className="hidden sm:inline">Fullscreen</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dual-Balance Settlement Engine Specimen Showcase */}
          <div className="mt-16 pt-12 border-t border-line/60">
            <RevealOnScroll className="max-w-2xl mx-auto text-center mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Transparent Tokenomics
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
                Dual-Balance Settlement Engine
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Spendable barter liquidity separated from immutable peer reputation.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {/* Direct Skill Exchange */}
              <RevealOnScroll delayMs={60}>
                <div className="group h-full rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-surface to-purple-50/30 dark:border-indigo-500/30 dark:bg-indigo-500/10 p-5 space-y-3 shadow-card hover:border-indigo-500/50 hover:-translate-y-1 hover:shadow-card-hover transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                        <ArrowLeftRight className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-ink">Direct Skill Exchange</span>
                        <span className="block text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">Bilateral Peer Barter</span>
                      </div>
                    </div>
                    <Badge variant="indigo">1.0&times; FP &amp; REP</Badge>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Two-sided barter with counter-offers, deliverable milestones, AI proof completeness scoring (&ge;50% gate), and independent partial refutation.
                  </p>
                </div>
              </RevealOnScroll>

              {/* Escrowed Favour */}
              <RevealOnScroll delayMs={140}>
                <div className="group h-full rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-surface to-orange-50/40 dark:border-amber-500/30 dark:bg-amber-500/10 p-5 space-y-3 shadow-card hover:border-amber-500/50 hover:-translate-y-1 hover:shadow-card-hover transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                        <HandCoins className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-ink">Escrowed Favour</span>
                        <span className="block text-[11px] text-amber-600 dark:text-amber-400 font-medium">One-Sided Bounty</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="amber">1.5&times; FP</Badge>
                      <Badge variant="emerald">2.0&times; REP</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Preview AI valuation in a free Draft, add optional bonus points, escrow from your wallet, and reward providers with boosted multipliers.
                  </p>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <RevealOnScroll className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            How SkillSwap Works
          </p>
          <h2 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Accountable peer-to-peer delivery
          </h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Structured bartering mechanics engineered with cryptographic transparency and AI quality gates.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ArrowLeftRight,
              gradient: 'from-indigo-500 to-indigo-600',
              title: 'Direct Skill Swaps',
              body: 'Propose structured multi-item exchanges with deadlines, negotiate via role-swapped counter-offers, and track side-by-side deliverables.',
            },
            {
              icon: Zap,
              gradient: 'from-amber-500 to-orange-600',
              title: '1.5× / 2.0× Favour Economy',
              body: 'Need help without bartering? Create a free Draft, inspect AI valuation, escrow FavourPoints, and reward providers with boosted FP & REP.',
            },
            {
              icon: CheckCircle2,
              gradient: 'from-emerald-500 to-teal-600',
              title: 'AI Proof Verification',
              body: 'Submit images, PDFs, or public links. AI evaluates work in memory against your deliverables (>= 50% threshold) before partner verification.',
            },
            {
              icon: FolderCheck,
              gradient: 'from-purple-500 to-pink-600',
              title: 'Verified Portfolios',
              body: 'Every settled Exchange and provided Favour publishes directly to your public profile with AI completeness scores, summaries, and proof links.',
            },
          ].map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <RevealOnScroll key={pillar.title} delayMs={idx * 75}>
                <Card hoverable className="group h-full space-y-4 p-6">
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${pillar.gradient} text-white shadow-md shadow-indigo-500/20 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:rotate-3`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-ink">{pillar.title}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{pillar.body}</p>
                </Card>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* Live Community Leaderboard Preview */}
      <section className="border-t border-line bg-surface/40 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <RevealOnScroll className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Live Community Pulse
              </p>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
                Top Ranked Contributors
              </h2>
            </div>
            <Link to="/leaderboard">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                View Full Leaderboard
              </Button>
            </Link>
          </RevealOnScroll>

          {leaderboardQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((k) => (
                <Card key={k} className="space-y-3">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-4 w-28" />
                </Card>
              ))}
            </div>
          ) : topContributors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {topContributors.map((entry, idx) => (
                <RevealOnScroll key={entry.userId} delayMs={idx * 80}>
                  <Link to={`/users/${entry.userId}`} className="block group h-full">
                    <Card hoverable className="h-full space-y-4 p-6 border-line/80 group-hover:border-indigo-500/40">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={entry.rank === 1 ? 'amber' : entry.rank === 2 ? 'slate' : 'indigo'}
                          icon={<Trophy className="h-3 w-3" />}
                        >
                          Rank #{entry.rank}
                        </Badge>
                        {entry.primaryCategory && (
                          <Badge variant="purple">{entry.primaryCategory}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3.5">
                        <Avatar name={entry.username} size="md" />
                        <div className="min-w-0">
                          <p className="text-base font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                            @{entry.username}
                          </p>
                          <RatingStars
                            value={entry.rating}
                            size="sm"
                            showValue
                            count={entry.ratingCount}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-line/80 pt-3 text-xs">
                        <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatPoints(entry.reputationScore, 'REP')}
                        </span>
                        <span className="font-mono tabular-nums text-ink-muted">
                          {entry.completedTasksCount} verified trades
                        </span>
                      </div>
                    </Card>
                  </Link>
                </RevealOnScroll>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <Award className="h-10 w-10 text-indigo-500 mx-auto mb-2" />
              <p className="text-base font-bold text-ink">Be the first on the Leaderboard</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Complete your first verified Exchange or Favour to climb the reputation ranks.
              </p>
            </Card>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8 sm:py-10 bg-surface/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
            <SkillSwapLogo size={28} showText={false} />
            <span className="font-bold text-ink">SkillSwap</span>
            <span className="hidden xs:inline">&middot;</span>
            <span>Peer-to-Peer Skill Bartering &amp; Verified Portfolios</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 font-medium">
            <Link to="/marketplace" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Marketplace
            </Link>
            <Link to="/leaderboard" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Leaderboard
            </Link>
            {!isAuthenticated && (
              <>
                <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Log in
                </Link>
                <Link to="/register" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>

      <Universe3DModal isOpen={universeModalOpen} onClose={() => setUniverseModalOpen(false)} />
    </div>
  );
}
