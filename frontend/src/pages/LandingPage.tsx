import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Compass,
  FolderCheck,
  HandCoins,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { categoriesApi } from '../api/categories';
import { usersApi } from '../api/users';
import { Avatar, Badge, Button, Card, RatingStars, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../hooks/queryKeys';
import { formatPoints } from '../utils/format';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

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
    <div className="min-h-screen bg-canvas text-ink">
      {/* Public SaaS Top Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-ink">SkillSwap</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-secondary">
            <Link to="/marketplace" className="hover:text-ink transition-colors">
              Marketplace
            </Link>
            <Link to="/leaderboard" className="hover:text-ink transition-colors">
              Leaderboard
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/exchanges" className="hover:text-ink transition-colors">
                  Exchanges
                </Link>
                <Link to="/favours" className="hover:text-ink transition-colors">
                  Favours
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <Link to="/marketplace">
                <Button size="sm" variant="primary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Open Workspace (@{user.username})
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost">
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

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-line bg-grid-pattern">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-3xl rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Valued Skill Barter &amp; Dual-Balance Economy
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-ink leading-[1.08]">
                Trade real craft.
                <span className="block text-indigo-600 dark:text-indigo-400">
                  Prove every outcome.
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-ink-secondary leading-relaxed">
                Swap skills directly with peers or fund one-sided Favours from your spendable{' '}
                <strong className="font-semibold text-ink">FavourPoints</strong> wallet—while AI
                proof evaluation and mutual verification turn every completed task into a permanent{' '}
                <strong className="font-semibold text-ink">Verified Portfolio</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <>
                    <Link to="/marketplace">
                      <Button size="lg" variant="primary" leftIcon={<Compass className="h-4 w-4" />}>
                        Browse Marketplace
                      </Button>
                    </Link>
                    <Link to="/exchanges">
                      <Button size="lg" variant="outline" leftIcon={<ArrowLeftRight className="h-4 w-4" />}>
                        My Exchanges
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register">
                      <Button size="lg" variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                        Create Free Account
                      </Button>
                    </Link>
                    <Link to="/marketplace">
                      <Button size="lg" variant="outline" leftIcon={<Compass className="h-4 w-4" />}>
                        Explore Marketplace
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Live Category Chips from Backend */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted mr-1">
                  Live Categories:
                </span>
                {categoriesQuery.isLoading ? (
                  <>
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </>
                ) : categories.length > 0 ? (
                  categories.slice(0, 6).map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-indigo-300 hover:text-indigo-600 transition-colors"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                        {cat.skillCount}
                      </span>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-ink-muted">Browse skills in Marketplace</span>
                )}
              </div>
            </div>

            {/* Interactive Economy Specimen Card */}
            <div className="lg:col-span-5">
              <Card padding="none" className="overflow-hidden border-line/90 shadow-modal">
                <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="text-xs font-semibold tracking-wide uppercase text-slate-300">
                      Dual-Balance Settlement Engine
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-indigo-300">AI Gate &ge; 50%</span>
                </div>

                <div className="p-5 space-y-4">
                  {/* Direct Exchange Row */}
                  <div className="rounded-xl border border-line bg-subtle/50 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-sm font-semibold text-ink">Direct Skill Exchange</span>
                      </div>
                      <Badge variant="indigo">1.0&times; FP &amp; REP</Badge>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      Two-sided barter with counter-offers, deliverable checklists, AI proof
                      completeness scoring, and independent partial refutation.
                    </p>
                  </div>

                  {/* Draft-First Favour Row */}
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 dark:border-amber-500/25 dark:bg-amber-500/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300">
                          <HandCoins className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-sm font-semibold text-ink">Escrowed Favour</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="amber">1.5&times; FP</Badge>
                        <Badge variant="emerald">2.0&times; REP</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      Preview AI valuation in a free Draft, add optional bonus points, escrow from
                      your wallet, and reward providers with boosted multipliers.
                    </p>
                  </div>

                  {/* Dual Balance Separation Explanation */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-lg border border-line bg-surface p-3">
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                        <Coins className="h-3.5 w-3.5" />
                        <span className="text-[11px] font-semibold uppercase tracking-wide">
                          FavourPoints
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Spendable wallet for funding Favours. Refunded automatically on cancel/reject.
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-surface p-3">
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span className="text-[11px] font-semibold uppercase tracking-wide">
                          ReputationScore
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Lifetime rank that never drops when you spend FP. Powers the Leaderboard.
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 4 SaaS Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            How SkillSwap Works
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Built for accountable peer-to-peer delivery
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: ArrowLeftRight,
              accent: 'text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
              title: 'Direct Skill Swaps',
              body: 'Propose structured multi-item exchanges with deadlines, negotiate via role-swapped counter-offers, and track side-by-side deliverables.',
            },
            {
              icon: Zap,
              accent: 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
              title: '1.5× / 2.0× Favour Economy',
              body: 'Need help without bartering? Create a free Draft, inspect AI valuation, escrow FavourPoints, and reward providers with boosted FP & REP.',
            },
            {
              icon: CheckCircle2,
              accent: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
              title: 'AI Proof Verification',
              body: 'Submit images, PDFs, or public links. AI evaluates work in memory against your deliverables (>= 50% threshold) before partner verification.',
            },
            {
              icon: FolderCheck,
              accent: 'text-purple-700 bg-purple-50 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
              title: 'Verified Portfolios',
              body: 'Every settled Exchange and provided Favour publishes directly to your public profile with AI completeness scores, summaries, and proof links.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="space-y-3">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${pillar.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-ink">{pillar.title}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">{pillar.body}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Live Community Leaderboard Preview */}
      <section className="border-t border-line bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Live Community Pulse
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
                Top Ranked Contributors
              </h2>
            </div>
            <Link to="/leaderboard">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Full Leaderboard
              </Button>
            </Link>
          </div>

          {leaderboardQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((k) => (
                <Card key={k} className="space-y-3">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-4 w-28" />
                </Card>
              ))}
            </div>
          ) : topContributors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {topContributors.map((entry) => (
                <Link key={entry.userId} to={`/users/${entry.userId}`} className="block group">
                  <Card hoverable className="h-full space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={entry.rank === 1 ? 'amber' : entry.rank === 2 ? 'slate' : 'indigo'}
                        icon={<Trophy className="h-3 w-3" />}
                      >
                        Rank #{entry.rank}
                      </Badge>
                      {entry.primaryCategory && (
                        <Badge variant="slate">{entry.primaryCategory}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <Avatar name={entry.username} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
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
                    <div className="flex items-center justify-between border-t border-line pt-3 text-xs">
                      <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatPoints(entry.reputationScore, 'REP')}
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        {entry.completedTasksCount} verified tasks
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="text-center py-10">
              <Award className="h-8 w-8 text-ink-muted mx-auto mb-2" />
              <p className="text-sm font-semibold text-ink">Be the first on the Leaderboard</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Complete your first verified Exchange or Favour to earn ReputationScore.
              </p>
            </Card>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">SkillSwap</span>
            <span>&middot;</span>
            <span>Peer-to-Peer Skill Bartering &amp; Verified Portfolios</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/marketplace" className="hover:text-ink transition-colors">
              Marketplace
            </Link>
            <Link to="/leaderboard" className="hover:text-ink transition-colors">
              Leaderboard
            </Link>
            {!isAuthenticated && (
              <>
                <Link to="/login" className="hover:text-ink transition-colors">
                  Log in
                </Link>
                <Link to="/register" className="hover:text-ink transition-colors">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
