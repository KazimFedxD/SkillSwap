import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  FileCheck2,
  HandCoins,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  UploadCloud,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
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
  Input,
  RatingStars,
  Skeleton,
  StatusBadge,
  Stepper,
  Textarea,
  Tooltip,
  type StepItem,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  useAcceptFavour,
  useCancelFavour,
  useFavourDetail,
  useRefuteFavour,
  useRejectFavour,
  useSubmitFavour,
  useSubmitFavourProof,
  useToggleFavourItem,
  useUpdateFavourDraft,
  useVerifyFavour,
} from '../hooks/useFavours';
import { useFavourReviews } from '../hooks/useReviews';
import type { ExchangeItemResponse, FavourResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import {
  formatDate,
  formatDateTime,
  formatPoints,
  formatScore,
  roundAwayFromZero,
} from '../utils/format';
import { getFavourPermissions, getFavourTurnBanner } from '../utils/permissions';
import { ensureExternalHref, getMaxExtraBonus } from '../utils/validation';

function buildFavourSteps(fav: FavourResponse): StepItem[] {
  const s = fav.favourStatus;
  if (s === 'Rejected' || s === 'Canceled') {
    return [
      { id: 'draft', label: 'Draft', status: 'complete' },
      { id: 'terminal', label: s, description: 'Escrow refunded if sent', status: 'error' },
    ];
  }

  return [
    {
      id: 'draft',
      label: 'Draft & AI Cost',
      description: `${fav.baseAiPoints} FP base`,
      status: s === 'Draft' ? 'current' : 'complete',
    },
    {
      id: 'requested',
      label: 'Escrowed Request',
      description: `${fav.totalFavourPoints} FP locked`,
      status: s === 'Draft' ? 'upcoming' : s === 'Requested' ? 'current' : 'complete',
    },
    {
      id: 'accepted',
      label: 'In Progress',
      description: 'Provider working',
      status:
        s === 'Draft' || s === 'Requested'
          ? 'upcoming'
          : s === 'Accepted'
            ? 'current'
            : s === 'Refuted'
              ? 'error'
              : 'complete',
    },
    {
      id: 'verify',
      label: 'Verification',
      description: 'Requester sign-off',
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
      description: fav.antiFarmingCapped ? '1.0× payout' : '1.5× FP / 2.0× REP',
      status: s === 'Completed' ? 'complete' : 'upcoming',
    },
  ];
}

export function FavourDetailPage() {
  const { id } = useParams();
  const favourId = Number(id);
  const { user } = useAuth();

  const favourQuery = useFavourDetail(favourId);
  const favour = favourQuery.data;

  const reviewsQuery = useFavourReviews(favourId, favour?.favourStatus);
  const reviews = reviewsQuery.data ?? [];

  const updateDraftMutation = useUpdateFavourDraft(favourId);
  const submitFavourMutation = useSubmitFavour(favourId);
  const cancelMutation = useCancelFavour(favourId);
  const acceptMutation = useAcceptFavour(favourId);
  const rejectMutation = useRejectFavour(favourId);
  const toggleItemMutation = useToggleFavourItem(favourId);
  const submitProofMutation = useSubmitFavourProof(favourId);
  const verifyMutation = useVerifyFavour(favourId);
  const refuteMutation = useRefuteFavour(favourId);

  // Draft Editor local state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftBonus, setDraftBonus] = useState(0);

  const [togglingItemId, setTogglingItemId] = useState<number | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [refuteOpen, setRefuteOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'cancel' | 'reject' | null>(null);

  useEffect(() => {
    if (favour) {
      setDraftTitle(favour.title);
      setDraftDescription(favour.description);
      setDraftBonus(favour.extraBonusPoints);
    }
  }, [favour?.id, favour?.title, favour?.description, favour?.extraBonusPoints]);

  if (favourQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (favourQuery.isError || !favour) {
    return (
      <EmptyState
        icon={<HandCoins className="h-5 w-5" />}
        title="Favour not found or access restricted"
        description={extractErrorMessage(
          favourQuery.error,
          'This favour does not exist or you do not have access to view it.'
        )}
        action={
          <Link to="/favours">
            <Button size="sm" variant="primary" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Favours
            </Button>
          </Link>
        }
      />
    );
  }

  const maxExtraBonus = getMaxExtraBonus(favour.baseAiPoints);
  const clampedBonus = Math.max(0, Math.min(maxExtraBonus, Math.round(draftBonus || 0)));
  const previewTotalCost =
    favour.favourStatus === 'Draft' ? favour.baseAiPoints + clampedBonus : favour.totalFavourPoints;

  const isDraftDirty =
    favour.favourStatus === 'Draft' &&
    (draftTitle.trim() !== favour.title ||
      draftDescription.trim() !== favour.description ||
      clampedBonus !== favour.extraBonusPoints);

  const previewProviderFp =
    favour.favourStatus === 'Draft' && clampedBonus !== favour.extraBonusPoints
      ? roundAwayFromZero(previewTotalCost * (favour.antiFarmingCapped ? 1.0 : 1.5))
      : favour.providerDisplayFavourPoints;

  const previewProviderRep =
    favour.favourStatus === 'Draft' && clampedBonus !== favour.extraBonusPoints
      ? roundAwayFromZero(previewTotalCost * (favour.antiFarmingCapped ? 1.0 : 2.0))
      : favour.providerDisplayReputationPoints;

  const perms = getFavourPermissions(favour, user, reviews, previewTotalCost);
  const banner = getFavourTurnBanner(favour, user);
  const steps = buildFavourSteps(favour);
  const partnerUsername = perms.isRequester ? favour.providerUsername : favour.requesterUsername;

  const walletBalance = user?.favourPoints ?? 0;
  const walletShortfall = Math.max(0, previewTotalCost - walletBalance);

  const bannerColors = {
    action:
      'border-indigo-300 bg-indigo-50/80 text-indigo-950 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-100',
    waiting:
      'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100',
    danger:
      'border-rose-300 bg-rose-50/90 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100',
    success:
      'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100',
    neutral: 'border-line bg-subtle text-ink',
  };

  const handleSaveDraft = async () => {
    if (!draftTitle.trim()) {
      toast.error('Favour title cannot be empty.');
      return;
    }
    try {
      await updateDraftMutation.mutateAsync({
        title: draftTitle.trim(),
        description: draftDescription.trim(),
        extraBonusPoints: clampedBonus,
      });
      toast.success('Draft changes saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSubmitAndEscrow = async () => {
    if (!perms.hasSufficientWallet) {
      toast.error(`Insufficient FavourPoints. You need ${walletShortfall} more FP.`);
      return;
    }
    if (!draftTitle.trim()) {
      toast.error('Favour title cannot be empty.');
      return;
    }

    try {
      if (isDraftDirty) {
        await updateDraftMutation.mutateAsync({
          title: draftTitle.trim(),
          description: draftDescription.trim(),
          extraBonusPoints: clampedBonus,
        });
      }
      const submitted = await submitFavourMutation.mutateAsync();
      toast.success(
        `Submitted! ${submitted.totalFavourPoints} FP placed in escrow for @${submitted.providerUsername}.`
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleConfirmCancelOrReject = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction === 'cancel') {
        const wasRequested = favour.favourStatus === 'Requested';
        await cancelMutation.mutateAsync();
        toast.success(
          wasRequested
            ? `Favour canceled — ${favour.totalFavourPoints} FP refunded to your wallet.`
            : 'Draft discarded.'
        );
      } else {
        await rejectMutation.mutateAsync();
        toast.success(
          `Favour rejected — ${favour.totalFavourPoints} FP refunded to @${favour.requesterUsername}.`
        );
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleAccept = async () => {
    try {
      await acceptMutation.mutateAsync();
      toast.success('Favour accepted! Complete the checklist and submit proof when ready.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleItem = async (item: ExchangeItemResponse) => {
    if (!perms.canToggleItem || togglingItemId !== null) return;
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
      const completed = await verifyMutation.mutateAsync();
      toast.success(
        `Verified! @${completed.providerUsername} earned +${completed.awardedFavourPoints} FP and +${completed.awardedReputationPoints} REP.`
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const doneCount = favour.requestedItems.filter((i) => i.isCompleted).length;
  const progressPct =
    favour.requestedItems.length > 0
      ? Math.round((doneCount / favour.requestedItems.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <Link to="/favours" className="inline-flex items-center gap-1 hover:text-ink font-medium">
              <ArrowLeft className="h-3.5 w-3.5" />
              Favours
            </Link>
            <span>/</span>
            <span className="font-mono">#{favour.id}</span>
            <span>&middot;</span>
            <span>
              Requester:{' '}
              <Link
                to={`/users/${favour.requesterId}`}
                className="font-semibold text-ink hover:text-indigo-600"
              >
                @{favour.requesterUsername}
              </Link>{' '}
              {perms.isRequester ? '(You)' : ''}
            </span>
            <span>&rarr;</span>
            <span>
              Provider:{' '}
              <Link
                to={`/users/${favour.providerId}`}
                className="font-semibold text-ink hover:text-indigo-600"
              >
                @{favour.providerUsername}
              </Link>{' '}
              {perms.isProvider ? '(You)' : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{favour.title}</h1>
            <StatusBadge status={favour.favourStatus} size="md" />
            {favour.antiFarmingCapped && (
              <Tooltip content="This pair has already completed 2 boosted favours in the last 30 days. Provider earns 1.0× FavourPoints and 1.0× ReputationScore instead of 1.5× / 2.0×.">
                <Badge variant="amber" size="md" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
                  Anti-Farming Cap Active (1.0&times;)
                </Badge>
              </Tooltip>
            )}
          </div>

          <p className="text-xs text-ink-muted">
            Created {formatDateTime(favour.createdAt)}
            {favour.completedAt ? ` · Completed ${formatDateTime(favour.completedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            leftIcon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${favourQuery.isFetching ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => favourQuery.refetch()}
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
              Accept Favour
            </Button>
          )}
          {perms.canReject && (
            <Button
              size="sm"
              variant="danger"
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => setConfirmAction('reject')}
            >
              Reject (Refunds Requester)
            </Button>
          )}
          {perms.canCancel && favour.favourStatus === 'Requested' && (
            <Button
              size="sm"
              variant="danger"
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => setConfirmAction('cancel')}
            >
              Cancel &amp; Refund {favour.totalFavourPoints} FP
            </Button>
          )}
        </div>
      </div>

      {/* Status Stepper */}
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

      {/* Step 2 Interactive Draft Bonus & Escrow Calculator */}
      {perms.canEditDraft && (
        <Card
          padding="lg"
          className="border-amber-300/80 dark:border-amber-500/40 bg-gradient-to-br from-surface to-amber-50/30 dark:to-amber-500/5 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="amber" icon={<Zap className="h-3 w-3" />}>
                Step 2 &middot; Draft-First Escrow Builder
              </Badge>
              <h2 className="mt-2 text-lg font-semibold text-ink">
                AI Valuation &amp; Optional Bonus Calculator
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Refine your request, optionally boost the payout with ExtraBonusPoints (max{' '}
                <strong className="font-mono">{maxExtraBonus} FP</strong>), then submit to escrow.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface px-4 py-2.5 text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted block">
                Your Spendable Wallet
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-amber-700 dark:text-amber-400">
                {formatPoints(walletBalance, 'FP')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Editable Fields */}
            <div className="lg:col-span-7 space-y-4">
              <Input
                label="Favour Title"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                required
              />
              <Textarea
                label="Scope & Description"
                rows={3}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
              />

              {/* ExtraBonusPoints Slider + Input */}
              <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="extra-bonus-slider"
                      className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                    >
                      ExtraBonusPoints (Optional Tip)
                    </label>
                    <p className="text-[11px] text-ink-muted">
                      Capped at min(2 &times; Base AI [{favour.baseAiPoints * 2}], 100) ={' '}
                      <span className="font-mono font-semibold">{maxExtraBonus} FP</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={maxExtraBonus}
                      step={1}
                      aria-label="Extra bonus points"
                      value={clampedBonus}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        setDraftBonus(
                          Number.isFinite(raw) ? Math.max(0, Math.min(maxExtraBonus, raw)) : 0
                        );
                      }}
                      className="w-20 h-8 rounded-lg border border-line bg-subtle px-2.5 text-right font-mono text-sm font-bold tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <span className="font-mono text-xs text-ink-muted">FP</span>
                  </div>
                </div>

                <input
                  id="extra-bonus-slider"
                  type="range"
                  min={0}
                  max={maxExtraBonus}
                  step={1}
                  value={clampedBonus}
                  onChange={(e) => setDraftBonus(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between font-mono text-[10px] text-ink-muted">
                  <span>0 FP</span>
                  <span>{Math.round(maxExtraBonus / 2)} FP</span>
                  <span>{maxExtraBonus} FP (Max)</span>
                </div>
              </div>
            </div>

            {/* Right Live Ledger & Provider Reward Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-amber-600" />
                  Escrow Breakdown
                </h3>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-ink-secondary">Base AI Valuation</dt>
                    <dd className="font-mono font-semibold tabular-nums text-ink">
                      {formatPoints(favour.baseAiPoints, 'FP')}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-secondary">Extra Bonus Points</dt>
                    <dd className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                      +{formatPoints(clampedBonus, 'FP')}
                    </dd>
                  </div>
                  <div className="border-t border-line pt-2 flex justify-between text-sm">
                    <dt className="font-bold text-ink">Total Escrow Required</dt>
                    <dd className="font-mono font-bold tabular-nums text-ink">
                      {formatPoints(previewTotalCost, 'FP')}
                    </dd>
                  </div>
                </dl>

                {!perms.hasSufficientWallet ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200 space-y-1"
                  >
                    <p className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Insufficient FavourPoints ({walletShortfall} FP short)
                    </p>
                    <p className="leading-snug">
                      Need {previewTotalCost} FP, you have {walletBalance} FP. Lower your bonus or
                      complete an Exchange/Favour first.
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Remaining wallet after escrow:{' '}
                    <strong className="font-mono tabular-nums">
                      {formatPoints(walletBalance - previewTotalCost, 'FP')}
                    </strong>
                  </p>
                )}
              </div>

              {/* Provider Reward Preview */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                    @{favour.providerUsername} Reward Preview
                  </span>
                  <Badge variant={favour.antiFarmingCapped ? 'amber' : 'emerald'}>
                    {favour.antiFarmingCapped ? '1.0× Capped' : '1.5× FP / 2.0× REP'}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-surface/90 border border-line px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-ink-muted">
                      Max FavourPoints
                    </p>
                    <p className="font-mono text-base font-bold tabular-nums text-amber-700 dark:text-amber-400">
                      +{formatPoints(previewProviderFp, 'FP')}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface/90 border border-line px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-ink-muted">
                      Max Reputation
                    </p>
                    <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{formatPoints(previewProviderRep, 'REP')}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-ink-secondary">
                  Final payout scales by AI proof completeness score (&ge; 50% required). Spending FP
                  never reduces your ReputationScore.
                </p>
              </div>
            </div>
          </div>

          {/* Draft Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
            <Button
              variant="ghost"
              size="sm"
              className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => setConfirmAction('cancel')}
            >
              Discard Draft
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                isLoading={updateDraftMutation.isPending}
                disabled={!isDraftDirty}
                leftIcon={<Save className="h-3.5 w-3.5" />}
                onClick={handleSaveDraft}
              >
                Save Draft Changes
              </Button>

              <Button
                variant="amber"
                size="md"
                isLoading={
                  submitFavourMutation.isPending ||
                  (updateDraftMutation.isPending && perms.hasSufficientWallet)
                }
                disabled={!perms.hasSufficientWallet}
                leftIcon={<Send className="h-4 w-4" />}
                onClick={handleSubmitAndEscrow}
              >
                Submit &amp; Escrow {formatPoints(previewTotalCost, 'FP')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Main Content Split: Scope & Deliverables + Escrow & Proof Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Deliverables Checklist */}
        <Card padding="lg" className="lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Requested Deliverables</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Delivered by{' '}
                <Link
                  to={`/users/${favour.providerId}`}
                  className="font-semibold text-ink hover:text-indigo-600"
                >
                  @{favour.providerUsername}
                </Link>
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">
              {doneCount}/{favour.requestedItems.length} ({progressPct}%)
            </span>
          </div>

          {favour.description && favour.favourStatus !== 'Draft' && (
            <p className="text-xs text-ink-secondary leading-relaxed rounded-lg border border-line bg-subtle/40 px-3.5 py-2.5">
              {favour.description}
            </p>
          )}

          {/* Refutation Banner */}
          {favour.refuteReason && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Revision requested by @{favour.requesterUsername}
                </p>
                <p className="leading-relaxed">{favour.refuteReason}</p>
              </div>
            </div>
          )}

          <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                favour.isProviderCompleted ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ul className="space-y-2.5">
            {favour.requestedItems.map((item) => {
              const busy = togglingItemId === item.id;
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    item.isCompleted
                      ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/25 dark:bg-emerald-500/5'
                      : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={!perms.canToggleItem || busy}
                      onClick={() => handleToggleItem(item)}
                      aria-label={
                        item.isCompleted
                          ? `Mark "${item.title}" incomplete`
                          : `Mark "${item.title}" complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        item.isCompleted
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : perms.canToggleItem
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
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

          {/* Provider Submit Proof CTA */}
          {perms.canSubmitProof && (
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
                <Tooltip content="Complete all requested items first" position="top" className="w-full">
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
        </Card>

        {/* Right Sidebar: Escrow Economics + Proof & Verification */}
        <div className="lg:col-span-5 space-y-5">
          {/* Financial Summary Card */}
          <Card padding="md" className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Coins className="h-3.5 w-3.5 text-amber-600" />
              Escrow &amp; Multiplier Summary
            </h2>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Base AI Points</dt>
                <dd className="font-mono font-semibold tabular-nums text-ink">
                  {formatPoints(favour.baseAiPoints, 'FP')}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Extra Bonus Points</dt>
                <dd className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  +{formatPoints(favour.extraBonusPoints, 'FP')}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-sm">
                <dt className="font-bold text-ink">Total Escrow</dt>
                <dd className="font-mono font-bold tabular-nums text-ink">
                  {formatPoints(favour.totalFavourPoints, 'FP')}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-950 dark:text-emerald-200">
                  {favour.favourStatus === 'Completed'
                    ? 'Settled Provider Payout'
                    : 'Provider Potential (at 100%)'}
                </span>
                <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {favour.antiFarmingCapped ? '1.0× / 1.0×' : '1.5× FP / 2.0× REP'}
                </span>
              </div>
              <p className="font-mono text-base font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {favour.favourStatus === 'Completed'
                  ? `+${formatPoints(favour.awardedFavourPoints, 'FP')} · +${formatPoints(favour.awardedReputationPoints, 'REP')}`
                  : `${formatPoints(favour.providerDisplayFavourPoints, 'FP')} · ${formatPoints(favour.providerDisplayReputationPoints, 'REP')}`}
              </p>
            </div>
          </Card>

          {/* Proof Viewer & Requester Verify Bar */}
          {(favour.isProviderCompleted ||
            favour.favourStatus === 'PendingVerification' ||
            favour.favourStatus === 'Completed') && (
            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                  <FileCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Submitted Proof &amp; AI Score
                </span>
                <Badge variant="emerald" size="md">
                  <span className="font-mono font-bold tabular-nums">
                    {formatScore(favour.completionScore)}
                  </span>
                </Badge>
              </div>

              {favour.completionScoreNote && (
                <p className="text-xs text-ink-secondary bg-subtle/60 rounded-lg border border-line px-3 py-2.5 leading-relaxed">
                  <strong className="text-ink">AI Evaluation:</strong> {favour.completionScoreNote}
                </p>
              )}

              {favour.proofNote && (
                <p className="text-xs text-ink-secondary leading-relaxed">
                  <strong className="text-ink">Provider Note:</strong> {favour.proofNote}
                </p>
              )}

              {favour.proofLinks.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Proof Links
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {favour.proofLinks.map((url, idx) => (
                      <a
                        key={idx}
                        href={ensureExternalHref(url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle/50 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:border-indigo-300 dark:text-indigo-400 max-w-full"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[230px]">{url}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {perms.canVerify && (
                <div className="pt-3 border-t border-line flex flex-col sm:flex-row gap-2">
                  <Button
                    variant="emerald"
                    size="sm"
                    className="flex-1"
                    isLoading={verifyMutation.isPending}
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                    onClick={handleVerify}
                  >
                    Verify &amp; Release Payout
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
                    onClick={() => setRefuteOpen(true)}
                  >
                    Refute
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Post-Completion Peer Reviews */}
      {favour.favourStatus === 'Completed' && (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <MessageSquareQuote className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                Favour Reviews
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Peer ratings for this completed favour.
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
              No reviews yet.{' '}
              {perms.canLeaveReview ? `Rate your experience with @${partnerUsername}!` : ''}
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
      <ProofSubmissionModal
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        title="Submit Favour Proof"
        subtitle="Upload image proof (JPG, PNG, or WebP) for AI review (>= 50% required to advance to Verification)."
        isSubmitting={submitProofMutation.isPending}
        onSubmitProof={async (formData) => {
          await submitProofMutation.mutateAsync(formData);
          toast.success('Proof passed AI review! Awaiting Requester verification.');
        }}
      />

      <RefuteModal
        open={refuteOpen}
        onClose={() => setRefuteOpen(false)}
        title={`Refute @${favour.providerUsername}'s Proof`}
        description="Escrow remains locked while the provider revises deliverables and resubmits proof."
        isSubmitting={refuteMutation.isPending}
        onConfirmRefute={async (reason) => {
          await refuteMutation.mutateAsync({ reason });
          toast.success(`Refutation sent to @${favour.providerUsername}.`);
        }}
      />

      <LeaveReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        targetType="Favour"
        targetId={favour.id}
        partnerUsername={partnerUsername}
      />

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmCancelOrReject}
        isLoading={cancelMutation.isPending || rejectMutation.isPending}
        title={
          confirmAction === 'reject'
            ? 'Reject this favour request?'
            : favour.favourStatus === 'Draft'
              ? 'Discard this draft?'
              : 'Cancel favour and refund escrow?'
        }
        description={
          confirmAction === 'reject'
            ? `Declining marks Favour #${favour.id} as Rejected and refunds the full ${favour.totalFavourPoints} FP escrow back to @${favour.requesterUsername}.`
            : favour.favourStatus === 'Draft'
              ? 'This discards your unpublished draft (no FavourPoints were deducted).'
              : `Canceling withdraws your request and immediately refunds ${favour.totalFavourPoints} FP back to your wallet.`
        }
        confirmLabel={
          confirmAction === 'reject'
            ? 'Reject & Refund'
            : favour.favourStatus === 'Draft'
              ? 'Discard Draft'
              : `Cancel & Refund ${favour.totalFavourPoints} FP`
        }
        confirmVariant="danger"
      />
    </div>
  );
}
