import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Compass,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Sparkles,
} from 'lucide-react';
import { ProposeExchangeModal } from '../components/modals/ProposeExchangeModal';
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
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useExchanges } from '../hooks/useExchanges';
import type { ExchangeResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatPoints, formatRelativeTime } from '../utils/format';
import { isExchangeActionNeeded } from '../utils/permissions';

type RoleFilter = 'all' | 'sent' | 'received';
type StatusTab =
  | 'all'
  | 'action'
  | 'Offered'
  | 'Accepted'
  | 'PendingVerification'
  | 'Refuted'
  | 'Completed'
  | 'closed';

export function ExchangesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const exchangesQuery = useExchanges();

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [search, setSearch] = useState('');

  const [proposeOpen, setProposeOpen] = useState(false);
  const [prefillPartnerId, setPrefillPartnerId] = useState<number | undefined>(undefined);
  const [prefillSkillId, setPrefillSkillId] = useState<number | undefined>(undefined);

  useEffect(() => {
    const partnerParam = searchParams.get('proposePartnerId');
    if (partnerParam) {
      const pid = Number(partnerParam);
      const sid = searchParams.get('skillId') ? Number(searchParams.get('skillId')) : undefined;
      if (Number.isInteger(pid) && pid > 0) {
        setPrefillPartnerId(pid);
        setPrefillSkillId(sid && sid > 0 ? sid : undefined);
        setProposeOpen(true);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('proposePartnerId');
      next.delete('skillId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const exchanges = exchangesQuery.data ?? [];

  const sortedExchanges = useMemo(
    () =>
      [...exchanges].sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt).getTime() -
          new Date(a.updatedAt ?? a.createdAt).getTime()
      ),
    [exchanges]
  );

  const counts = useMemo(() => {
    const c = {
      all: sortedExchanges.length,
      action: 0,
      Offered: 0,
      Accepted: 0,
      PendingVerification: 0,
      Refuted: 0,
      Completed: 0,
      closed: 0,
    };
    for (const ex of sortedExchanges) {
      if (isExchangeActionNeeded(ex, user?.id)) c.action++;
      if (ex.exchangeStatus === 'Offered') c.Offered++;
      else if (ex.exchangeStatus === 'Accepted') c.Accepted++;
      else if (ex.exchangeStatus === 'PendingVerification') c.PendingVerification++;
      else if (ex.exchangeStatus === 'Refuted') c.Refuted++;
      else if (ex.exchangeStatus === 'Completed') c.Completed++;
      else c.closed++;
    }
    return c;
  }, [sortedExchanges, user?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedExchanges.filter((ex) => {
      if (roleFilter === 'sent' && ex.offerorId !== user?.id) return false;
      if (roleFilter === 'received' && ex.offereeId !== user?.id) return false;

      if (statusTab === 'action' && !isExchangeActionNeeded(ex, user?.id)) return false;
      else if (
        statusTab === 'closed' &&
        !['Countered', 'Rejected', 'Canceled'].includes(ex.exchangeStatus)
      ) {
        return false;
      } else if (
        statusTab !== 'all' &&
        statusTab !== 'action' &&
        statusTab !== 'closed' &&
        ex.exchangeStatus !== statusTab
      ) {
        return false;
      }

      if (q) {
        const hay = `${ex.title} ${ex.offerorUsername} ${ex.offereeUsername}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [sortedExchanges, roleFilter, statusTab, search, user?.id]);

  const renderExchangeCard = (ex: ExchangeResponse, idx: number) => {
    const isOfferor = user?.id === ex.offerorId;
    const partnerUsername = isOfferor ? ex.offereeUsername : ex.offerorUsername;
    const actionNeeded = isExchangeActionNeeded(ex, user?.id);

    const offeredDone = ex.offeredItems.filter((i) => i.isCompleted).length;
    const requestedDone = ex.requestedItems.filter((i) => i.isCompleted).length;

    return (
      <Link
        key={ex.id}
        to={`/exchanges/${ex.id}`}
        className="block group animate-stagger-in"
        style={{ '--stagger': Math.min(idx, 8) } as CSSProperties}
      >
        <Card
          hoverable
          className={`space-y-4 ${
            actionNeeded ? 'ring-1 ring-indigo-500/35 border-indigo-300/80 dark:border-indigo-500/40' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ex.exchangeStatus} />
                {ex.counter && (
                  <Badge variant="purple" icon={<Repeat className="h-3 w-3" />}>
                    Counter #{ex.counterNumber}
                  </Badge>
                )}
                {actionNeeded && (
                  <Badge variant="indigo" icon={<Sparkles className="h-3 w-3" />}>
                    Action Needed
                  </Badge>
                )}
                <Badge variant="slate">{isOfferor ? 'Sent (Offeror)' : 'Received (Offeree)'}</Badge>
              </div>
              <h3 className="text-base font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate pt-0.5">
                {ex.title}
              </h3>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle/70 px-2.5 py-1 font-mono text-xs tabular-nums">
                <span className="font-semibold text-ink">
                  {formatPoints(ex.totalOfferedPoints)}
                </span>
                <ArrowLeftRight className="h-3 w-3 text-ink-muted" />
                <span className="font-semibold text-ink">
                  {formatPoints(ex.totalRequestedPoints)}
                </span>
                <span className="text-[10px] text-ink-muted">pts</span>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                Updated {formatRelativeTime(ex.updatedAt ?? ex.createdAt)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line">
            <div className="rounded-lg bg-subtle/50 border border-line/80 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink-muted">
                  Offeror @{ex.offerorUsername} {isOfferor ? '(You)' : ''}
                </p>
                <p className="text-xs font-mono tabular-nums text-ink-secondary mt-0.5">
                  {offeredDone}/{ex.offeredItems.length} deliverables
                </p>
              </div>
              {ex.isOfferedCompleted && (
                <Badge variant="emerald" icon={<CheckCircle2 className="h-3 w-3" />}>
                  {Math.round(ex.offerorCompletionScore)}% AI
                </Badge>
              )}
            </div>

            <div className="rounded-lg bg-subtle/50 border border-line/80 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-ink-muted">
                  Offeree @{ex.offereeUsername} {!isOfferor ? '(You)' : ''}
                </p>
                <p className="text-xs font-mono tabular-nums text-ink-secondary mt-0.5">
                  {requestedDone}/{ex.requestedItems.length} deliverables
                </p>
              </div>
              {ex.isRequestedCompleted && (
                <Badge variant="emerald" icon={<CheckCircle2 className="h-3 w-3" />}>
                  {Math.round(ex.offereeCompletionScore)}% AI
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar name={partnerUsername} size="xs" />
              <span className="truncate">
                Partner: <strong className="text-ink">@{partnerUsername}</strong>
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
              Open Workspace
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
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Direct Exchanges</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Negotiate two-sided skill barters, track deliverables, submit AI-scored proof, and verify outcomes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${exchangesQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => exchangesQuery.refetch()}
          >
            Sync
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setPrefillPartnerId(undefined);
              setPrefillSkillId(undefined);
              setProposeOpen(true);
            }}
          >
            Propose Exchange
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
                { id: 'sent', label: 'Sent (Offeror)' },
                { id: 'received', label: 'Received (Offeree)' },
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
              placeholder="Search title or partner..."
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
            { id: 'Offered', label: 'Offered', count: counts.Offered },
            { id: 'Accepted', label: 'In Progress', count: counts.Accepted },
            { id: 'PendingVerification', label: 'Verification', count: counts.PendingVerification },
            { id: 'Refuted', label: 'Refuted', count: counts.Refuted },
            { id: 'Completed', label: 'Completed', count: counts.Completed },
            { id: 'closed', label: 'Closed', count: counts.closed },
          ]}
        />
      </div>

      {/* Content */}
      {exchangesQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : exchangesQuery.isError ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-5 w-5" />}
          title="Could not load exchanges"
          description={extractErrorMessage(exchangesQuery.error)}
          action={
            <Button size="sm" variant="outline" onClick={() => exchangesQuery.refetch()}>
              Retry
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-5 w-5" />}
          title={
            exchanges.length === 0
              ? 'No active exchanges yet'
              : 'No exchanges match your current filters'
          }
          description={
            exchanges.length === 0
              ? 'Find a member in the Marketplace or propose a direct two-sided skill swap right now.'
              : 'Try switching status tabs or clearing your role/search filter.'
          }
          action={
            exchanges.length === 0 ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setProposeOpen(true)}
                >
                  Propose Exchange
                </Button>
                <Link to="/marketplace">
                  <Button size="sm" variant="outline" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                    Browse Marketplace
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map(renderExchangeCard)}
        </div>
      )}

      <ProposeExchangeModal
        open={proposeOpen}
        onClose={() => {
          setProposeOpen(false);
          setPrefillPartnerId(undefined);
          setPrefillSkillId(undefined);
        }}
        initialPartnerId={prefillPartnerId}
        initialSkillId={prefillSkillId}
      />
    </div>
  );
}
