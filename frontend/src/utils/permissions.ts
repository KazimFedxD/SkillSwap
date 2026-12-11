import type {
  ExchangeItemResponse,
  ExchangeResponse,
  FavourResponse,
  MyProfileResponse,
  ReviewResponse,
} from '../types/api';

export interface TurnBanner {
  tone: 'action' | 'waiting' | 'danger' | 'success' | 'neutral';
  title: string;
  description: string;
}

export interface ExchangePermissions {
  isOfferor: boolean;
  isOfferee: boolean;
  isParticipant: boolean;
  mySideSubmitted: boolean;
  partnerSideSubmitted: boolean;
  allMyItemsCompleted: boolean;
  iVerified: boolean;
  partnerVerified: boolean;
  canAccept: boolean;
  canReject: boolean;
  canCounter: boolean;
  canCancel: boolean;
  canToggleItem: (item: ExchangeItemResponse) => boolean;
  canSubmitProof: boolean;
  canClickSubmitProof: boolean;
  canVerify: boolean;
  canRefute: boolean;
  canLeaveReview: boolean;
  hasReviewed: boolean;
}

export function getExchangePermissions(
  ex: ExchangeResponse,
  currentUserId: number | undefined,
  reviews: ReviewResponse[] = []
): ExchangePermissions {
  const isOfferor = Boolean(currentUserId && currentUserId === ex.offerorId);
  const isOfferee = Boolean(currentUserId && currentUserId === ex.offereeId);
  const isParticipant = isOfferor || isOfferee;

  const mySideSubmitted = isOfferor
    ? ex.isOfferedCompleted
    : isOfferee
      ? ex.isRequestedCompleted
      : false;
  const partnerSideSubmitted = isOfferor
    ? ex.isRequestedCompleted
    : isOfferee
      ? ex.isOfferedCompleted
      : false;

  const myItems = isOfferor ? ex.offeredItems : isOfferee ? ex.requestedItems : [];
  const allMyItemsCompleted = myItems.length > 0 && myItems.every((i) => i.isCompleted);

  const iVerified = isOfferor ? ex.offerorsOk : isOfferee ? ex.offereesOk : false;
  const partnerVerified = isOfferor ? ex.offereesOk : isOfferee ? ex.offerorsOk : false;

  const isInProgressStatus = ex.exchangeStatus === 'Accepted' || ex.exchangeStatus === 'Refuted';
  const hasReviewed = Boolean(
    currentUserId && reviews.some((r) => r.reviewerId === currentUserId)
  );

  return {
    isOfferor,
    isOfferee,
    isParticipant,
    mySideSubmitted,
    partnerSideSubmitted,
    allMyItemsCompleted,
    iVerified,
    partnerVerified,
    canAccept: isOfferee && ex.exchangeStatus === 'Offered',
    canReject: isOfferee && ex.exchangeStatus === 'Offered',
    canCounter: isOfferee && ex.exchangeStatus === 'Offered',
    canCancel: isOfferor && ex.exchangeStatus === 'Offered',
    canToggleItem: (item: ExchangeItemResponse) =>
      isParticipant &&
      isInProgressStatus &&
      !mySideSubmitted &&
      item.providerId === currentUserId,
    canSubmitProof: isParticipant && isInProgressStatus && !mySideSubmitted,
    canClickSubmitProof:
      isParticipant && isInProgressStatus && !mySideSubmitted && allMyItemsCompleted,
    canVerify: isParticipant && ex.exchangeStatus === 'PendingVerification' && !iVerified,
    canRefute: isParticipant && ex.exchangeStatus === 'PendingVerification',
    canLeaveReview: isParticipant && ex.exchangeStatus === 'Completed' && !hasReviewed,
    hasReviewed,
  };
}

export function getExchangeTurnBanner(
  ex: ExchangeResponse,
  currentUserId: number | undefined
): TurnBanner {
  const perms = getExchangePermissions(ex, currentUserId);
  const partnerName = perms.isOfferor ? ex.offereeUsername : ex.offerorUsername;

  if (!perms.isParticipant) {
    return {
      tone: 'success',
      title: 'Verified Completed Exchange',
      description: `Public portfolio record of the completed skill exchange between @${ex.offerorUsername} and @${ex.offereeUsername}.`,
    };
  }

  switch (ex.exchangeStatus) {
    case 'Offered':
      if (perms.isOfferee) {
        return {
          tone: 'action',
          title: `Action Required: Respond to @${ex.offerorUsername}'s proposal`,
          description:
            'Review both sides of the barter terms. You can Accept as-is, send a Counter-Offer with swapped roles, or Reject.',
        };
      }
      return {
        tone: 'waiting',
        title: `Waiting on @${ex.offereeUsername} to respond`,
        description:
          'Your exchange proposal has been sent. You may cancel it while it remains in Offered status.',
      };

    case 'Countered':
      return {
        tone: 'neutral',
        title: 'Superseded by a Counter-Offer',
        description:
          'This proposal was countered and locked. Continue negotiating on the child counter-exchange.',
      };

    case 'Accepted': {
      const myItems = perms.isOfferor ? ex.offeredItems : ex.requestedItems;
      const doneCount = myItems.filter((i) => i.isCompleted).length;
      if (!perms.mySideSubmitted) {
        return {
          tone: 'action',
          title: `Your Turn: Deliver & submit proof (${doneCount}/${myItems.length} items done)`,
          description:
            'Check off all of your deliverables below, then submit proof links or files for AI evaluation (>= 50% required).',
        };
      }
      const myScore = perms.isOfferor ? ex.offerorCompletionScore : ex.offereeCompletionScore;
      return {
        tone: 'waiting',
        title: `Proof passed AI review (${Math.round(myScore)}%) — waiting on @${partnerName}`,
        description: `Once @${partnerName} completes their checklist and submits proof, mutual verification unlocks.`,
      };
    }

    case 'Refuted':
      if (!perms.mySideSubmitted) {
        return {
          tone: 'danger',
          title: `Revision Required: @${partnerName} refuted your submission`,
          description:
            'Inspect their refutation feedback on your deliverables pane, revise as needed, and resubmit proof for AI evaluation.',
        };
      }
      return {
        tone: 'waiting',
        title: `Waiting on @${partnerName} to resubmit refuted proof`,
        description:
          'Your own submission remains approved and locked. Mutual verification resumes as soon as your partner resubmits.',
      };

    case 'PendingVerification':
      if (!perms.iVerified) {
        return {
          tone: 'action',
          title: `Action Required: Verify or refute @${partnerName}'s proof`,
          description:
            'Review the AI completeness evaluation and proof links on your partner’s panel. Both sides must verify to settle payouts.',
        };
      }
      return {
        tone: 'waiting',
        title: `You verified @${partnerName}'s work — awaiting their confirmation`,
        description: `Payouts (${ex.totalOfferedPoints} / ${ex.totalRequestedPoints} base pts scaled by AI score) release as soon as @${partnerName} clicks Verify.`,
      };

    case 'Completed':
      return {
        tone: 'success',
        title: 'Exchange Settled & Added to Verified Portfolios',
        description:
          'Both parties verified delivery. AI-scaled FavourPoints and ReputationScore have been credited.',
      };

    case 'Rejected':
      return {
        tone: 'neutral',
        title: 'Proposal Rejected',
        description: `@${ex.offereeUsername} declined this exchange proposal.`,
      };

    case 'Canceled':
      return {
        tone: 'neutral',
        title: 'Proposal Canceled',
        description: `@${ex.offerorUsername} canceled this proposal before acceptance.`,
      };
  }
}

export function isExchangeActionNeeded(
  ex: ExchangeResponse,
  currentUserId: number | undefined
): boolean {
  const p = getExchangePermissions(ex, currentUserId);
  return p.canAccept || p.canSubmitProof || p.canVerify;
}

export interface FavourPermissions {
  isRequester: boolean;
  isProvider: boolean;
  isParticipant: boolean;
  allItemsCompleted: boolean;
  canEditDraft: boolean;
  canSubmitDraft: boolean;
  hasSufficientWallet: boolean;
  canCancel: boolean;
  canAccept: boolean;
  canReject: boolean;
  canToggleItem: boolean;
  canSubmitProof: boolean;
  canClickSubmitProof: boolean;
  canVerify: boolean;
  canRefute: boolean;
  canLeaveReview: boolean;
  hasReviewed: boolean;
}

export function getFavourPermissions(
  fav: FavourResponse,
  currentUser: MyProfileResponse | null | undefined,
  reviews: ReviewResponse[] = [],
  previewTotalCost?: number
): FavourPermissions {
  const userId = currentUser?.id;
  const isRequester = Boolean(userId && userId === fav.requesterId);
  const isProvider = Boolean(userId && userId === fav.providerId);
  const isParticipant = isRequester || isProvider;
  const allItemsCompleted =
    fav.requestedItems.length > 0 && fav.requestedItems.every((i) => i.isCompleted);

  const requiredCost = previewTotalCost ?? fav.totalFavourPoints;
  const hasSufficientWallet = (currentUser?.favourPoints ?? 0) >= requiredCost;
  const isProviderWorkPhase =
    fav.favourStatus === 'Accepted' || fav.favourStatus === 'Refuted';
  const hasReviewed = Boolean(userId && reviews.some((r) => r.reviewerId === userId));

  return {
    isRequester,
    isProvider,
    isParticipant,
    allItemsCompleted,
    canEditDraft: isRequester && fav.favourStatus === 'Draft',
    canSubmitDraft: isRequester && fav.favourStatus === 'Draft',
    hasSufficientWallet,
    canCancel:
      isRequester && (fav.favourStatus === 'Draft' || fav.favourStatus === 'Requested'),
    canAccept: isProvider && fav.favourStatus === 'Requested',
    canReject: isProvider && fav.favourStatus === 'Requested',
    canToggleItem: isProvider && isProviderWorkPhase && !fav.isProviderCompleted,
    canSubmitProof: isProvider && isProviderWorkPhase && !fav.isProviderCompleted,
    canClickSubmitProof:
      isProvider && isProviderWorkPhase && !fav.isProviderCompleted && allItemsCompleted,
    canVerify: isRequester && fav.favourStatus === 'PendingVerification',
    canRefute: isRequester && fav.favourStatus === 'PendingVerification',
    canLeaveReview: isParticipant && fav.favourStatus === 'Completed' && !hasReviewed,
    hasReviewed,
  };
}

export function getFavourTurnBanner(
  fav: FavourResponse,
  currentUser: MyProfileResponse | null | undefined
): TurnBanner {
  const perms = getFavourPermissions(fav, currentUser);

  if (!perms.isParticipant) {
    return {
      tone: 'success',
      title: 'Verified Completed Favour',
      description: `Completed by @${fav.providerUsername} for @${fav.requesterUsername} with ${Math.round(fav.completionScore)}% AI completeness score.`,
    };
  }

  switch (fav.favourStatus) {
    case 'Draft':
      return {
        tone: 'action',
        title: 'Step 2: Review AI Valuation, Optional Bonus & Escrow Points',
        description: `0 FP deducted so far. Adjust optional ExtraBonusPoints below, then click Submit & Escrow to send this request to @${fav.providerUsername}.`,
      };

    case 'Requested':
      if (perms.isProvider) {
        return {
          tone: 'action',
          title: `Action Required: Accept or Reject @${fav.requesterUsername}'s Favour Request`,
          description: `${fav.totalFavourPoints} FP is held in escrow. Accept to start work and earn up to ${fav.providerDisplayFavourPoints} FP & ${fav.providerDisplayReputationPoints} REP.`,
        };
      }
      return {
        tone: 'waiting',
        title: `Waiting on @${fav.providerUsername} (${fav.totalFavourPoints} FP in escrow)`,
        description:
          'You can cancel anytime before acceptance for an automatic 100% escrow refund.',
      };

    case 'Accepted':
      if (perms.isProvider) {
        const done = fav.requestedItems.filter((i) => i.isCompleted).length;
        return {
          tone: 'action',
          title: `Your Turn: Complete deliverables (${done}/${fav.requestedItems.length}) & submit proof`,
          description:
            'Mark every requested item complete, then upload proof files/links for AI scoring (>= 50% required).',
        };
      }
      return {
        tone: 'waiting',
        title: `@${fav.providerUsername} is working on your favour`,
        description: `${fav.totalFavourPoints} FP remains safely in escrow until you verify their submitted proof.`,
      };

    case 'Refuted':
      if (perms.isProvider) {
        return {
          tone: 'danger',
          title: `Revision Required: @${fav.requesterUsername} refuted your proof`,
          description:
            'Address the feedback highlighted below and resubmit proof for AI review.',
        };
      }
      return {
        tone: 'waiting',
        title: `Waiting on @${fav.providerUsername} to resubmit revised proof`,
        description:
          'You requested revisions. Escrow remains locked until revised work is verified.',
      };

    case 'PendingVerification':
      if (perms.isRequester) {
        return {
          tone: 'action',
          title: `Action Required: Review @${fav.providerUsername}'s proof & release payout`,
          description: `AI scored this submission ${Math.round(fav.completionScore)}%. Verify to release payout or Refute with revision notes.`,
        };
      }
      return {
        tone: 'waiting',
        title: `Proof passed AI review (${Math.round(fav.completionScore)}%) — waiting on @${fav.requesterUsername}`,
        description: 'Your FavourPoints and ReputationScore payout releases upon verification.',
      };

    case 'Completed':
      return {
        tone: 'success',
        title: 'Favour Completed & Settled',
        description: `@${fav.providerUsername} received +${fav.awardedFavourPoints} FP and +${fav.awardedReputationPoints} REP.`,
      };

    case 'Rejected':
      return {
        tone: 'neutral',
        title: 'Favour Rejected — Escrow Refunded',
        description: `@${fav.providerUsername} declined this request. Any escrowed FavourPoints were refunded to @${fav.requesterUsername}.`,
      };

    case 'Canceled':
      return {
        tone: 'neutral',
        title: 'Favour Canceled',
        description: `@${fav.requesterUsername} canceled this favour.`,
      };
  }
}

export function isFavourActionNeeded(
  fav: FavourResponse,
  currentUser: MyProfileResponse | null | undefined
): boolean {
  const p = getFavourPermissions(fav, currentUser);
  return p.canSubmitDraft || p.canAccept || p.canSubmitProof || p.canVerify;
}
