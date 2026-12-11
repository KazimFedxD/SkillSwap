import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Sparkles,
  Star,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CounterOfferModal } from '../components/modals/CounterOfferModal';
import { LeaveReviewModal } from '../components/modals/LeaveReviewModal';
import { ProofSubmissionModal } from '../components/modals/ProofSubmissionModal';
import { RefuteModal } from '../components/modals/RefuteModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  RatingStars,
  Skeleton,
  StatusBadge,
  Stepper,
  Tooltip,
  type StepItem,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  useAcceptExchange,
  useCancelExchange,
  useExchangeDetail,
  useRefuteExchange,
  useRejectExchange,
  useSubmitExchangeProof,
  useToggleExchangeItem,
  useVerifyExchange,
} from '../hooks/useExchanges';
import { useExchangeReviews } from '../hooks/useReviews';
import type { ExchangeItemResponse, ExchangeResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatDate, formatDateTime, formatPoints, formatScore } from '../utils/format';
import { getExchangePermissions, getExchangeTurnBanner } from '../utils/permissions';
import { ensureExternalHref } from '../utils/validation';

function buildExchangeSteps(ex: ExchangeResponse): StepItem[] {
  const s = ex.exchangeStatus;
  const bothProofSubmitted = ex.isOfferedCompleted && ex.isRequestedCompleted;

  if (s === 'Rejected' || s === 'Canceled' || s === 'Countered') {
    return [
      { id: 'offered', label: 'Offered', status: 'complete' },
      { id: 'terminal', label: s, status: 'error' },
    ];
  }

  return [
    {
      id: 'offered',
      label: 'Offered',
      description: 'Terms proposed',
      status: s === 'Offered' ? 'current' : 'complete',
    },
    {
      id: 'accepted',
      label: 'Accepted',
      description: 'Deliverables active',
      status:
        s === 'Offered'
          ? 'upcoming'
          : s === 'Accepted' && !bothProofSubmitted
            ? 'current'
            : s === 'Refuted'
              ? 'error'
              : 'complete',
    },
    {
      id: 'proof',
      label: 'Proof & AI Review',
      description: 'AI score >= 50%',
      status:
        s === 'Offered'
          ? 'upcoming'
          : s === 'Refuted'
            ? 'error'
            : s === 'Accepted'
              ? 'current'
              : 'complete',
    },
    {
      id: 'verify',
      label: 'Mutual Verification',
      description: `${(ex.offerorsOk ? 1 : 0) + (ex.offereesOk ? 1 : 0)}/2 verified`,
      status:
        s === 'Completed'
          ? 'complete'
          : s === 'PendingVerification'
            ? 'current'
            : 'upcoming',
    },
    {
      id: 'completed',
      label: 'Completed',
      description: 'Payouts settled',
      status: s === 'Completed' ? 'complete' : 'upcoming',
    },
  ];
}

export function ExchangeDetailPage() {
  const { id } = useParams();
  const exchangeId = Number(id);
  const { user } = useAuth();

  const exchangeQuery = useExchangeDetail(exchangeId);
  const exchange = exchangeQuery.data;

  const reviewsQuery = useExchangeReviews(exchangeId, exchange?.exchangeStatus);
  const reviews = reviewsQuery.data ?? [];

  const acceptMutation = useAcceptExchange(exchangeId);
  const rejectMutation = useRejectExchange(exchangeId);
  const cancelMutation = useCancelExchange(exchangeId);
  const toggleItemMutation = useToggleExchangeItem(exchangeId);
  const submitProofMutation = useSubmitExchangeProof(exchangeId);
  const verifyMutation = useVerifyExchange(exchangeId);
  const refuteMutation = useRefuteExchange(exchangeId);

  const [togglingItemId, setTogglingItemId] = useState<number | null>(null);
  const [counterOpen, setCounterOpen] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [refuteOpen, setRefuteOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'reject' | 'cancel' | null>(null);

  if (exchangeQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (exchangeQuery.isError || !exchange) {
    return (
      <EmptyState
        icon={<ArrowLeftRight className="h-5 w-5" />}
        title="Exchange not found or access restricted"
        description={extractErrorMessage(
          exchangeQuery.error,
          'This exchange either does not exist or you do not have permission to view it.'
        )}
        action={
          <Link to="/exchanges">
            <Button size="sm" variant="primary" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Exchanges
            </Button>
          </Link>
        }
      />
    );
  }

  const perms = getExchangePermissions(exchange, user?.id, reviews);
  const banner = getExchangeTurnBanner(exchange, user?.id);
  const steps = buildExchangeSteps(exchange);
  const partnerUsername = perms.isOfferor ? exchange.offereeUsername : exchange.offerorUsername;

  const bannerColors = {
    action:
      'border-indigo-300 bg-indigo-50/80 text-indigo-950 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-100',
    waiting:
      'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100',
    danger:
      'border-rose-300 bg-rose-50/90 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100',
    success:
      'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100',
    neutral:
      'border-line bg-subtle text-ink',
  };

  const handleAccept = async () => {
    try {
      await acceptMutation.mutateAsync();
      toast.success('Exchange accepted! Deliverables are now active.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleConfirmRejectOrCancel = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction === 'reject') {
        await rejectMutation.mutateAsync();
        toast.success('Exchange proposal rejected.');
      } else {
        await cancelMutation.mutateAsync();
        toast.success('Exchange proposal canceled.');
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleItem = async (item: ExchangeItemResponse) => {
    if (!perms.canToggleItem(item) || togglingItemId !== null) return;
    setTogglingItemId(item.id);
    try {
      await toggleItemMutation.mutateAsync({ itemId: item.id, complete: !item.isCompleted });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setTogglingItemId(null);
    }
  };

  const handleVerify = async () => {
    try {
      const updated = await verifyMutation.mutateAsync();
      if (updated.exchangeStatus === 'Completed') {
        toast.success('Exchange completed! FavourPoints and ReputationScore have been credited.');
      } else {
        toast.success(`Verified @${partnerUsername}'s work! Waiting for their verification.`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const renderSidePane = (side: 'offeror' | 'offeree') => {
    const isOfferorSide = side === 'offeror';
    const isMyPane = isOfferorSide ? perms.isOfferor : perms.isOfferee;
    const ownerId = isOfferorSide ? exchange.offerorId : exchange.offereeId;
    const ownerUsername = isOfferorSide ? exchange.offerorUsername : exchange.offereeUsername;
    const items = isOfferorSide ? exchange.offeredItems : exchange.requestedItems;
    const description = isOfferorSide ? exchange.offerorDescription : exchange.offereeDescription;
    const basePoints = isOfferorSide ? exchange.totalOfferedPoints : exchange.totalRequestedPoints;
    const awardedPoints = isOfferorSide
      ? exchange.offerorAwardedPoints
      : exchange.offereeAwardedPoints;
    const isSubmitted = isOfferorSide ? exchange.isOfferedCompleted : exchange.isRequestedCompleted;
    const score = isOfferorSide ? exchange.offerorCompletionScore : exchange.offereeCompletionScore;
    const scoreNote = isOfferorSide
      ? exchange.offerorCompletionScoreNote
      : exchange.offereeCompletionScoreNote;
    const proofLinks = isOfferorSide ? exchange.offerorProofLinks : exchange.offereeProofLinks;
    const proofNote = isOfferorSide ? exchange.offerorProofNote : exchange.offereeProofNote;
    // Polarity: offerorRefuteReason is why Offeree refuted Offeror's work; offereeRefuteReason is why Offeror refuted Offeree's work
    const refuteReason = isOfferorSide ? exchange.offerorRefuteReason : exchange.offereeRefuteReason;

    const doneCount = items.filter((i) => i.isCompleted).length;
    const progressPct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

    return (
      <Card
        padding="none"
        className={`flex flex-col overflow-hidden ${
          isMyPane ? 'border-indigo-300/80 dark:border-indigo-500/40' : ''
        }`}
      >
        {/* Pane Header */}
        <div className="border-b border-line bg-subtle/40 px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={ownerUsername} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {isOfferorSide ? 'Offeror Deliverables' : 'Offeree Deliverables'}
                </span>
                {isMyPane && <Badge variant="indigo">You</Badge>}
              </div>
              <Link
                to={`/users/${ownerId}`}
                className="text-sm font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 truncate block"
              >
                @{ownerUsername}
              </Link>
            </div>
          </div>

          <div className="text-right shrink-0">
            {exchange.exchangeStatus === 'Completed' ? (
              <Badge variant="emerald" size="md" icon={<Award className="h-3.5 w-3.5" />}>
                +{formatPoints(awardedPoints, 'pts')}
              </Badge>
            ) : (
              <div>
                <span className="font-mono text-sm font-bold tabular-nums text-ink">
                  {formatPoints(basePoints, 'pts')}
                </span>
                <p className="text-[10px] text-ink-muted">AI side valuation</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4 flex-1 flex flex-col">
          {description && (
            <p className="text-xs text-ink-secondary leading-relaxed bg-subtle/40 rounded-lg border border-line/70 px-3 py-2.5">
              {description}
            </p>
          )}

          {/* Refutation Alert on THIS side */}
          {refuteReason && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Refuted by @{isOfferorSide ? exchange.offereeUsername : exchange.offerorUsername}
                </p>
                <p className="leading-relaxed">{refuteReason}</p>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-secondary">Deliverables Checklist</span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {doneCount}/{items.length} ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isSubmitted ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Checklist Items */}
          <ul className="space-y-2.5">
            {items.map((item) => {
              const toggleable = perms.canToggleItem(item);
              const busy = togglingItemId === item.id;
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    item.isCompleted
                      ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/25 dark:bg-emerald-500/5'
                      : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={!toggleable || busy}
                      onClick={() => handleToggleItem(item)}
                      aria-label={
                        item.isCompleted
                          ? `Mark "${item.title}" incomplete`
                          : `Mark "${item.title}" complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        item.isCompleted
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : toggleable
                            ? 'border-slate-300 dark:border-slate-600 bg-surface hover:border-indigo-500'
                            : 'border-line bg-subtle/80 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : item.isCompleted ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : null}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p
                          className={`text-sm font-semibold ${
                            item.isCompleted ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {item.title}
                        </p>
                        <Link
                          to={`/skills/${item.skillId}`}
                          className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {item.skillName}
                        </Link>
                      </div>
                      {item.note && (
                        <p className="text-xs text-ink-secondary leading-snug">{item.note}</p>
                      )}
                      <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <Calendar className="h-3 w-3" />
                        <span>Due {formatDate(item.deadline)}</span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Submit Proof Action (Only for my pane when allowed) */}
          {isMyPane && perms.canSubmitProof && (
            <div className="pt-2">
              {perms.canClickSubmitProof ? (
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  leftIcon={<UploadCloud className="h-4 w-4" />}
                  onClick={() => setProofOpen(true)}
                >
                  Submit Proof for AI Review
                </Button>
              ) : (
                <Tooltip content="Complete all your checklist items first" position="top" className="w-full">
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full"
                    disabled
                    leftIcon={<UploadCloud className="h-4 w-4" />}
                  >
                    Submit Proof for AI Review
                  </Button>
                </Tooltip>
              )}
            </div>
          )}

          {/* Proof Evaluation Card (Visible once submitted or previously scored) */}
          {isSubmitted && (
            <div className="mt-auto rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <FileCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Proof Passed AI Review
                </span>
                <Badge variant="emerald" size="md">
                  <span className="font-mono font-bold tabular-nums">{formatScore(score)}</span> AI Score
                </Badge>
              </div>

              {scoreNote && (
                <p className="text-xs text-emerald-900/90 dark:text-emerald-200/90 leading-relaxed">
                  <strong>AI Summary:</strong> {scoreNote}
                </p>
              )}

              {proofNote && (
                <p className="text-xs text-ink-secondary bg-surface/80 rounded-lg border border-line px-3 py-2">
                  <strong className="text-ink">Submitter Note:</strong> {proofNote}
                </p>
              )}

              {proofLinks.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Submitted Proof Links
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {proofLinks.map((url, idx) => (
                      <a
                        key={idx}
                        href={ensureExternalHref(url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-indigo-600 hover:border-indigo-300 dark:text-indigo-400 max-w-full"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[240px]">{url}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <Link
              to="/exchanges"
              className="inline-flex items-center gap-1 hover:text-ink font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exchanges
            </Link>
            <span>/</span>
            <span className="font-mono">#{exchange.id}</span>
            {exchange.parentExchangeId > 0 && (
              <>
                <span>&middot;</span>
                <Link
                  to={`/exchanges/${exchange.parentExchangeId}`}
                  className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 hover:underline font-medium"
                >
                  <Repeat className="h-3 w-3" />
                  Counter #{exchange.counterNumber} (Parent #{exchange.parentExchangeId})
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{exchange.title}</h1>
            <StatusBadge status={exchange.exchangeStatus} size="md" />
          </div>

          <p className="text-xs text-ink-muted">
            Created {formatDateTime(exchange.createdAt)}
            {exchange.completedAt ? ` · Completed ${formatDateTime(exchange.completedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${exchangeQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => exchangeQuery.refetch()}
          >
            Sync
          </Button>

          {perms.canAccept && (
            <Button
              size="sm"
              variant="emerald"
              isLoading={acceptMutation.isPending}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              onClick={handleAccept}
            >
              Accept Exchange
            </Button>
          )}
          {perms.canCounter && (
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Repeat className="h-3.5 w-3.5" />}
              onClick={() => setCounterOpen(true)}
            >
              Counter-Offer
            </Button>
          )}
          {perms.canReject && (
            <Button
              size="sm"
              variant="danger"
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => setConfirmAction('reject')}
            >
              Reject
            </Button>
          )}
          {perms.canCancel && (
            <Button
              size="sm"
              variant="danger"
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => setConfirmAction('cancel')}
            >
              Cancel Proposal
            </Button>
          )}
        </div>
      </div>

      {/* Visual Status Stepper */}
      <Card padding="md">
        <Stepper steps={steps} />
      </Card>

      {/* Contextual Action / Turn Banner */}
      <div className={`rounded-xl border px-4 py-3.5 flex items-start gap-3 ${bannerColors[banner.tone]}`}>
        <div className="mt-0.5 shrink-0">
          {banner.tone === 'action' ? (
            <Sparkles className="h-4 w-4" />
          ) : banner.tone === 'danger' ? (
            <AlertTriangle className="h-4 w-4" />
          ) : banner.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold">{banner.title}</p>
          <p className="mt-0.5 text-xs opacity-90 leading-relaxed">{banner.description}</p>
        </div>
      </div>

      {/* Split-Pane Offeror vs Offeree Deliverables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {renderSidePane('offeror')}
        {renderSidePane('offeree')}
      </div>

      {/* Mutual Verification & Settlement Panel */}
      {(exchange.exchangeStatus === 'PendingVerification' ||
        exchange.exchangeStatus === 'Completed') && (
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                {exchange.exchangeStatus === 'Completed'
                  ? 'Settled Payouts & Verification Record'
                  : 'Mutual Verification Required'}
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                {exchange.exchangeStatus === 'Completed'
                  ? 'Final payouts scaled by AI completeness score (1.0× FavourPoints & 1.0× ReputationScore).'
                  : 'Both parties must click Verify to settle FavourPoints and ReputationScore payouts.'}
              </p>
            </div>

            {exchange.exchangeStatus === 'PendingVerification' && perms.isParticipant && (
              <div className="flex flex-wrap items-center gap-2">
                {perms.canVerify && (
                  <Button
                    variant="emerald"
                    size="sm"
                    isLoading={verifyMutation.isPending}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={handleVerify}
                  >
                    Verify @{partnerUsername}&apos;s Work
                  </Button>
                )}
                {perms.canRefute && (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<AlertTriangle className="h-4 w-4" />}
                    onClick={() => setRefuteOpen(true)}
                  >
                    Refute Partner&apos;s Work
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-subtle/40 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  @{exchange.offerorUsername} verified @{exchange.offereeUsername}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">Offeror sign-off (`offerorsOk`)</p>
              </div>
              <Badge variant={exchange.offerorsOk ? 'emerald' : 'amber'}>
                {exchange.offerorsOk ? 'Verified' : 'Pending'}
              </Badge>
            </div>

            <div className="rounded-xl border border-line bg-subtle/40 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  @{exchange.offereeUsername} verified @{exchange.offerorUsername}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">Offeree sign-off (`offereesOk`)</p>
              </div>
              <Badge variant={exchange.offereesOk ? 'emerald' : 'amber'}>
                {exchange.offereesOk ? 'Verified' : 'Pending'}
              </Badge>
            </div>
          </div>

          {exchange.exchangeStatus === 'Completed' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-line">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-4">
                <p className="text-xs font-medium text-ink-secondary">
                  @{exchange.offerorUsername} Earned
                </p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  +{formatPoints(exchange.offerorAwardedPoints, 'FP')} &middot; +
                  {formatPoints(exchange.offerorAwardedPoints, 'REP')}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {exchange.totalOfferedPoints} base pts &times;{' '}
                  {formatScore(exchange.offerorCompletionScore)} AI score
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-4">
                <p className="text-xs font-medium text-ink-secondary">
                  @{exchange.offereeUsername} Earned
                </p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  +{formatPoints(exchange.offereeAwardedPoints, 'FP')} &middot; +
                  {formatPoints(exchange.offereeAwardedPoints, 'REP')}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {exchange.totalRequestedPoints} base pts &times;{' '}
                  {formatScore(exchange.offereeCompletionScore)} AI score
                </p>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Post-Completion Peer Reviews Section */}
      {exchange.exchangeStatus === 'Completed' && (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <MessageSquareQuote className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                Exchange Reviews
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Peer ratings published for this completed exchange.
              </p>
            </div>
            {perms.canLeaveReview && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Star className="h-3.5 w-3.5" />}
                onClick={() => setReviewOpen(true)}
              >
                Leave a Review for @{partnerUsername}
              </Button>
            )}
          </div>

          {reviewsQuery.isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : reviews.length === 0 ? (
            <p className="text-xs text-ink-muted rounded-xl border border-dashed border-line p-5 text-center">
              No reviews submitted yet.{' '}
              {perms.canLeaveReview
                ? `Share feedback on working with @${partnerUsername}!`
                : ''}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-line bg-subtle/40 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/users/${rev.reviewerId}`}
                      className="inline-flex items-center gap-2 text-xs font-bold text-ink hover:text-indigo-600"
                    >
                      <Avatar name={rev.reviewerUsername} size="xs" />@{rev.reviewerUsername}
                    </Link>
                    <RatingStars value={rev.rating} size="sm" showValue />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {rev.comment || 'No written comment.'}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Reviewed @{rev.revieweeUsername} &middot; {formatDate(rev.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Modals */}
      <CounterOfferModal
        open={counterOpen}
        onClose={() => setCounterOpen(false)}
        exchange={exchange}
      />

      <ProofSubmissionModal
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        title="Submit Exchange Proof"
        subtitle="Upload screenshots/PDFs or public work links for AI grading against your deliverables."
        isSubmitting={submitProofMutation.isPending}
        onSubmitProof={async (formData) => {
          const updated = await submitProofMutation.mutateAsync(formData);
          if (updated.exchangeStatus === 'PendingVerification') {
            toast.success('Both proofs passed AI review! Ready for mutual verification.');
          } else {
            toast.success('Your proof passed AI review! Waiting on your partner.');
          }
        }}
      />

      <RefuteModal
        open={refuteOpen}
        onClose={() => setRefuteOpen(false)}
        title={`Refute @${partnerUsername}'s Submission`}
        description="Only your partner's side will reset for revision — your own verified proof stays intact."
        isSubmitting={refuteMutation.isPending}
        onConfirmRefute={async (reason) => {
          await refuteMutation.mutateAsync({ reason });
          toast.success(`Refutation sent to @${partnerUsername} for revision.`);
        }}
      />

      <LeaveReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        targetType="Exchange"
        targetId={exchange.id}
        partnerUsername={partnerUsername}
      />

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmRejectOrCancel}
        isLoading={rejectMutation.isPending || cancelMutation.isPending}
        title={confirmAction === 'reject' ? 'Reject this exchange?' : 'Cancel your proposal?'}
        description={
          confirmAction === 'reject'
            ? `Declining marks Exchange #${exchange.id} as Rejected permanently. If you prefer different terms, use Counter-Offer instead.`
            : `Canceling withdraws your proposal to @${exchange.offereeUsername} permanently.`
        }
        confirmLabel={confirmAction === 'reject' ? 'Reject Exchange' : 'Cancel Proposal'}
        confirmVariant="danger"
      />
    </div>
  );
}
