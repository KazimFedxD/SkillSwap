import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Award, Medal, RefreshCw, ShieldCheck, Tag, Trophy } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  RatingStars,
  Select,
  Skeleton,
  TableRowSkeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';
import { useLeaderboard } from '../hooks/useUsers';
import { extractErrorMessage } from '../utils/errors';
import { formatPoints } from '../utils/format';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('');
  const [limit, setLimit] = useState(20);

  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];

  const leaderboardQuery = useLeaderboard({
    category: selectedCategory || undefined,
    limit,
  });
  const entries = leaderboardQuery.data ?? [];

  const topThree = entries.slice(0, 3);

  const podiumStyles = [
    {
      ring: 'border-amber-400/50 bg-gradient-to-b from-amber-500/15 via-surface to-surface dark:border-amber-400/30 dark:from-amber-500/20 shadow-glow-amber hover:border-amber-400 transition-all',
      badge: 'amber' as const,
      medal: 'text-amber-500 dark:text-amber-400 animate-pulse',
    },
    {
      ring: 'border-indigo-300/60 bg-gradient-to-b from-indigo-500/10 via-surface to-surface dark:border-indigo-500/30 dark:from-indigo-600/15 shadow-glow-indigo hover:border-indigo-400 transition-all',
      badge: 'indigo' as const,
      medal: 'text-indigo-400',
    },
    {
      ring: 'border-orange-400/40 bg-gradient-to-b from-orange-500/10 via-surface to-surface dark:border-orange-500/25 dark:from-orange-500/15 shadow-card hover:border-orange-400 transition-all',
      badge: 'amber' as const,
      medal: 'text-orange-500 dark:text-orange-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink">Community Leaderboard</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Top SkillSwap craftspeople ranked by lifetime ReputationScore, peer ratings, and verified completions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-32">
            <Select
              aria-label="Leaderboard size"
              value={String(limit)}
              onChange={(e) => setLimit(Number(e.target.value))}
              options={[
                { value: '10', label: 'Top 10' },
                { value: '20', label: 'Top 20' },
                { value: '50', label: 'Top 50' },
                { value: '100', label: 'Top 100' },
              ]}
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${leaderboardQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => leaderboardQuery.refetch()}
          >
            Sync
          </Button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            !selectedCategory
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 border border-transparent'
              : 'bg-surface text-ink-secondary border border-line hover:text-ink hover:border-indigo-500/40 hover:bg-subtle'
          }`}
        >
          All Categories
        </button>
        {categoriesQuery.isLoading ? (
          <>
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
          </>
        ) : (
          categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? '' : cat.name)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 border border-transparent'
                    : 'bg-surface text-ink-secondary border border-line hover:text-ink hover:border-indigo-500/40 hover:bg-subtle'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums px-1.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-subtle text-ink-muted'
                  }`}
                >
                  {cat.skillCount}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Top 3 Podium */}
      {leaderboardQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((k) => (
            <Card key={k} className="space-y-3">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-5 w-32" />
            </Card>
          ))}
        </div>
      ) : topThree.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const style = podiumStyles[idx] ?? podiumStyles[2];
            const isMe = user?.id === entry.userId;
            return (
              <Link
                key={entry.userId}
                to={`/users/${entry.userId}`}
                className="block group animate-stagger-in"
                style={{ '--stagger': idx } as CSSProperties}
              >
                <Card hoverable className={`h-full space-y-4 ${style.ring}`}>
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={style.badge}
                      size="md"
                      icon={
                        idx === 0 ? (
                          <Trophy className={`h-3.5 w-3.5 ${style.medal}`} />
                        ) : (
                          <Medal className={`h-3.5 w-3.5 ${style.medal}`} />
                        )
                      }
                    >
                      Rank #{entry.rank}
                    </Badge>
                    {entry.primaryCategory && (
                      <Badge variant="slate" icon={<Tag className="h-3 w-3" />}>
                        {entry.primaryCategory}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <Avatar name={entry.username} size="lg" />
                    <div className="min-w-0">
                      <p className="text-base font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                        @{entry.username}
                        {isMe ? ' (You)' : ''}
                      </p>
                      <RatingStars
                        value={entry.rating}
                        size="sm"
                        showValue
                        count={entry.ratingCount}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-line/80 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      {formatPoints(entry.reputationScore, 'REP')}
                    </span>
                    <span className="font-mono tabular-nums text-ink-muted">
                      {entry.completedTasksCount} verified tasks
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : null}

      {/* Full Ranking Table */}
      {leaderboardQuery.isError ? (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="Could not load leaderboard"
          description={extractErrorMessage(leaderboardQuery.error)}
          action={
            <Button size="sm" variant="outline" onClick={() => leaderboardQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : !leaderboardQuery.isLoading && entries.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No contributors ranked in this category yet"
          description={
            selectedCategory
              ? `No members currently offer skills in "${selectedCategory}".`
              : 'Be the first to complete a verified Exchange or Favour!'
          }
          action={
            selectedCategory ? (
              <Button size="sm" variant="outline" onClick={() => setSelectedCategory('')}>
                Show All Categories
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {/* Mobile Stacked Ranking List */}
          <div className="sm:hidden divide-y divide-line">
            {leaderboardQuery.isLoading
              ? Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="p-4 space-y-2.5">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                ))
              : entries.map((entry) => {
                  const isMe = user?.id === entry.userId;
                  return (
                    <Link
                      key={entry.userId}
                      to={`/users/${entry.userId}`}
                      className={`block p-4 space-y-2.5 transition-colors active:bg-subtle/60 ${
                        isMe ? 'bg-indigo-50/40 dark:bg-indigo-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-bold tabular-nums text-ink-muted shrink-0">
                            #{entry.rank}
                          </span>
                          <Avatar name={entry.username} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-ink truncate">
                                @{entry.username}
                              </span>
                              {isMe && <Badge variant="indigo">You</Badge>}
                            </div>
                            {entry.primaryCategory && (
                              <span className="text-[11px] text-ink-muted">
                                {entry.primaryCategory}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                          {formatPoints(entry.reputationScore, 'REP')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-ink-muted pl-7">
                        <RatingStars
                          value={entry.rating}
                          size="sm"
                          showValue
                          count={entry.ratingCount}
                        />
                        <span className="font-mono tabular-nums">
                          {entry.completedTasksCount} tasks
                        </span>
                      </div>
                    </Link>
                  );
                })}
          </div>

          {/* Desktop Ranking Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 w-20">Rank</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Primary Category</th>
                  <th className="px-4 py-3 text-right">Reputation</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3 text-right">Verified Tasks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {leaderboardQuery.isLoading
                  ? Array.from({ length: 6 }).map((_, idx) => <TableRowSkeleton key={idx} cols={6} />)
                  : entries.map((entry) => {
                      const isMe = user?.id === entry.userId;
                      return (
                        <tr
                          key={entry.userId}
                          className={`transition-colors hover:bg-subtle/50 ${
                            isMe ? 'bg-indigo-50/40 dark:bg-indigo-500/10' : ''
                          }`}
                        >
                          <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-ink-secondary">
                            #{entry.rank}
                          </td>
                          <td className="px-4 py-3.5">
                            <Link
                              to={`/users/${entry.userId}`}
                              className="inline-flex items-center gap-2.5 group"
                            >
                              <Avatar name={entry.username} size="sm" />
                              <span className="font-semibold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                @{entry.username}
                              </span>
                              {isMe && <Badge variant="indigo">You</Badge>}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5">
                            {entry.primaryCategory ? (
                              <Badge variant="slate">{entry.primaryCategory}</Badge>
                            ) : (
                              <span className="text-ink-muted">&mdash;</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatPoints(entry.reputationScore, 'REP')}
                          </td>
                          <td className="px-4 py-3.5">
                            <RatingStars
                              value={entry.rating}
                              size="sm"
                              showValue
                              count={entry.ratingCount}
                            />
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink-secondary">
                            {entry.completedTasksCount}
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
