import { useState } from 'react';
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
      ring: 'border-amber-300 bg-gradient-to-b from-amber-50/80 to-surface dark:border-amber-500/40 dark:from-amber-500/15',
      badge: 'amber' as const,
      medal: 'text-amber-500',
    },
    {
      ring: 'border-slate-300 bg-gradient-to-b from-slate-100/80 to-surface dark:border-slate-600 dark:from-slate-700/30',
      badge: 'slate' as const,
      medal: 'text-slate-400',
    },
    {
      ring: 'border-orange-300/80 bg-gradient-to-b from-orange-50/70 to-surface dark:border-orange-500/35 dark:from-orange-500/10',
      badge: 'indigo' as const,
      medal: 'text-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Community Leaderboard</h2>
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
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border whitespace-nowrap transition-colors ${
            !selectedCategory
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-surface text-ink-secondary border-line hover:text-ink hover:bg-subtle'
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-surface text-ink-secondary border-line hover:text-ink hover:bg-subtle'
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
              <Link key={entry.userId} to={`/users/${entry.userId}`} className="block group">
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
          <div className="overflow-x-auto">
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
