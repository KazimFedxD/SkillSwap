import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Coins,
  Compass,
  HandCoins,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DraftFavourModal } from '../components/modals/DraftFavourModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  Input,
  StatusBadge,
  Tabs,
  Tooltip,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useFavours } from '../hooks/useFavours';
import type { FavourResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatPoints, formatRelativeTime } from '../utils/format';
import { isFavourActionNeeded } from '../utils/permissions';

type RoleFilter = 'all' | 'requester' | 'provider';
type StatusTab =
  | 'all'
  | 'action'
  | 'Draft'
  | 'Requested'
  | 'Accepted'
  | 'PendingVerification'
  | 'Refuted'
  | 'Completed'
  | 'closed';

export function FavoursPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const favoursQuery = useFavours();

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [search, setSearch] = useState('');

  const [draftOpen, setDraftOpen] = useState(false);
  const [prefillProviderId, setPrefillProviderId] = useState<number | undefined>(undefined);
  const [prefillSkillId, setPrefillSkillId] = useState<number | undefined>(undefined);

  useEffect(() => {
    const provParam = searchParams.get('draftProviderId');
    if (provParam) {
      const pid = Number(provParam);
      const sid = searchParams.get('skillId') ? Number(searchParams.get('skillId')) : undefined;
      if (Number.isInteger(pid) && pid > 0) {
        setPrefillProviderId(pid);
        setPrefillSkillId(sid && sid > 0 ? sid : undefined);
        setDraftOpen(true);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('draftProviderId');
      next.delete('skillId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const favours = favoursQuery.data ?? [];

  const sortedFavours = useMemo(
    () =>
      [...favours].sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt).getTime() -
          new Date(a.updatedAt ?? a.createdAt).getTime()
      ),
    [favours]
  );

  const counts = useMemo(() => {
    const c = {
      all: sortedFavours.length,
      action: 0,
      Draft: 0,
      Requested: 0,
      Accepted: 0,
      PendingVerification: 0,
      Refuted: 0,
      Completed: 0,
      closed: 0,
    };
    for (const fav of sortedFavours) {
      if (isFavourActionNeeded(fav, user)) c.action++;
      if (fav.favourStatus === 'Draft') c.Draft++;
      else if (fav.favourStatus === 'Requested') c.Requested++;
      else if (fav.favourStatus === 'Accepted') c.Accepted++;
      else if (fav.favourStatus === 'PendingVerification') c.PendingVerification++;
      else if (fav.favourStatus === 'Refuted') c.Refuted++;
      else if (fav.favourStatus === 'Completed') c.Completed++;
      else c.closed++;
    }
    return c;
  }, [sortedFavours, user]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedFavours.filter((fav) => {
      if (roleFilter === 'requester' && fav.requesterId !== user?.id) return false;
      if (roleFilter === 'provider' && fav.providerId !== user?.id) return false;

      if (statusTab === 'action' && !isFavourActionNeeded(fav, user)) return false;
      else if (
        statusTab === 'closed' &&
        !['Rejected', 'Canceled'].includes(fav.favourStatus)
      ) {
        return false;
      } else if (
        statusTab !== 'all' &&
        statusTab !== 'action' &&
        statusTab !== 'closed' &&
        fav.favourStatus !== statusTab
      ) {
        return false;
      }

      if (q) {
        const hay = `${fav.title} ${fav.requesterUsername} ${fav.providerUsername}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [sortedFavours, roleFilter, statusTab, search, user]);

  const renderCard = (fav: FavourResponse, idx: number) => {
    const isRequester = user?.id === fav.requesterId;
    const actionNeeded = isFavourActionNeeded(fav, user);
    const doneItems = fav.requestedItems.filter((i) => i.isCompleted).length;

    return (
      <Link
        key={fav.id}
        to={`/favours/${fav.id}`}
        className="block group animate-stagger-in"
        style={{ '--stagger': Math.min(idx, 8) } as CSSProperties}
      >
        <Card
          hoverable
          className={`space-y-4 ${
            actionNeeded
              ? 'ring-1 ring-amber-500/40 border-amber-300/80 dark:border-amber-500/40'
              : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={fav.favourStatus} />
                {actionNeeded && (
                  <Badge variant="indigo" icon={<Sparkles className="h-3 w-3" />}>
                    Action Needed
                  </Badge>
                )}
                <Badge variant="slate">
                  {isRequester ? 'Requested by Me' : 'Provided by Me'}
                </Badge>
                {fav.antiFarmingCapped && (
                  <Tooltip content="Anti-Farming pair cap active (max 2 boosted favours per 30 days): Provider earns 1.0× FP & 1.0× REP.">
                    <Badge variant="amber" icon={<ShieldAlert className="h-3 w-3" />}>
                      1.0&times; Cap
                    </Badge>
                  </Tooltip>
                )}
              </div>
              <h3 className="text-base font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate pt-0.5">
                {fav.title}
              </h3>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-amber-900 dark:text-amber-300">
                <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                {formatPoints(fav.totalFavourPoints, 'FP')}
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                {fav.favourStatus === 'Draft' ? 'Draft escrow preview' : 'Escrow cost'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line">
            <div className="rounded-lg bg-subtle/50 border border-line/80 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink-muted">Deliverables</p>
                <p className="text-xs font-mono tabular-nums text-ink-secondary mt-0.5">
                  {doneItems}/{fav.requestedItems.length} completed
                </p>
              </div>
              {fav.extraBonusPoints > 0 && (
                <Badge variant="amber">+{fav.extraBonusPoints} Bonus</Badge>
              )}
            </div>

            <div className="rounded-lg bg-subtle/50 border border-line/80 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink-muted">
                  {fav.favourStatus === 'Completed' ? 'Provider Settled' : 'Provider Potential'}
                </p>
                <p className="text-xs font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {fav.favourStatus === 'Completed'
                    ? `+${fav.awardedFavourPoints} FP · +${fav.awardedReputationPoints} REP`
                    : `${fav.providerDisplayFavourPoints} FP · ${fav.providerDisplayReputationPoints} REP`}
                </p>
              </div>
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar
                name={isRequester ? fav.providerUsername : fav.requesterUsername}
                size="xs"
              />
              <span className="truncate">
                @{fav.requesterUsername} &rarr; @{fav.providerUsername}
              </span>
              <span className="text-ink-muted shrink-0">
                &middot; {formatRelativeTime(fav.updatedAt ?? fav.createdAt)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
              {fav.favourStatus === 'Draft' ? 'Open Draft Builder' : 'Open Workspace'}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Card>
      </Link>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Favours &amp; Escrow</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Draft point-funded requests with free AI valuation, escrow FavourPoints, or earn 1.5&times; FP &amp; 2.0&times; REP providing favours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 dark:border-amber-500/30 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-300">
              <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Wallet:</span>
              <strong className="font-mono tabular-nums">
                {formatPoints(user.favourPoints, 'FP')}
              </strong>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${favoursQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => favoursQuery.refetch()}
          >
            Sync
          </Button>
          <Button
            variant="amber"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setPrefillProviderId(undefined);
              setPrefillSkillId(undefined);
              setDraftOpen(true);
            }}
          >
            Draft New Favour
          </Button>
        </div>
      </div>

      {/* Filters & Status Tabs */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex w-full sm:w-fit overflow-x-auto no-scrollbar rounded-xl border border-line bg-subtle p-1">
            {(
              [
                { id: 'all', label: 'All Roles' },
                { id: 'requester', label: 'Requested by Me' },
                { id: 'provider', label: 'Provided by Me' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRoleFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap flex-1 sm:flex-initial text-center transition-all ${
                  roleFilter === opt.id
                    ? 'bg-surface text-ink shadow-card font-semibold'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="w-full md:w-72">
            <Input
              placeholder="Search title, requester, or provider..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        <Tabs<StatusTab>
          activeId={statusTab}
          onChange={setStatusTab}
          items={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'action', label: 'Action Needed', count: counts.action },
            { id: 'Draft', label: 'Drafts', count: counts.Draft },
            { id: 'Requested', label: 'Requested', count: counts.Requested },
            { id: 'Accepted', label: 'In Progress', count: counts.Accepted },
            { id: 'PendingVerification', label: 'Verification', count: counts.PendingVerification },
            { id: 'Refuted', label: 'Refuted', count: counts.Refuted },
            { id: 'Completed', label: 'Completed', count: counts.Completed },
            { id: 'closed', label: 'Closed', count: counts.closed },
          ]}
        />
      </div>

      {/* Results */}
      {favoursQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : favoursQuery.isError ? (
        <EmptyState
          icon={<HandCoins className="h-5 w-5" />}
          title="Could not load favours"
          description={extractErrorMessage(favoursQuery.error)}
          action={
            <Button size="sm" variant="outline" onClick={() => favoursQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<HandCoins className="h-5 w-5" />}
          title={
            favours.length === 0
              ? 'No favours yet'
              : 'No favours match your current filters'
          }
          description={
            favours.length === 0
              ? 'Create a free Draft to see AI valuation before committing FavourPoints, or browse skills to pick a provider.'
              : 'Try selecting another status tab or clearing your role/search filter.'
          }
          action={
            favours.length === 0 ? (
              <>
                <Button
                  size="sm"
                  variant="amber"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setDraftOpen(true)}
                >
                  Draft New Favour
                </Button>
                <Link to="/marketplace">
                  <Button size="sm" variant="outline" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                    Browse Skills
                  </Button>
                </Link>
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setRoleFilter('all');
                  setStatusTab('all');
                  setSearch('');
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{filtered.map(renderCard)}</div>
      )}

      <DraftFavourModal
        open={draftOpen}
        onClose={() => {
          setDraftOpen(false);
          setPrefillProviderId(undefined);
          setPrefillSkillId(undefined);
        }}
        initialProviderId={prefillProviderId}
        initialSkillId={prefillSkillId}
      />
    </div>
  );
}
