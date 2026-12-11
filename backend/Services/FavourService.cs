using SkillSwap.Data;
using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public class FavourService(DataManager db, IAiService ai) : IFavourService
{
    public const int MaxBoostedFavoursPerPairIn30Days = 2;
    private const int AbsoluteMaxExtraBonusPoints = 100;
    private const double MinAiCompletionScore = 50.0;

    private bool IsPairAntiFarmingCapped(int userA, int userB)
    {
        DateTime cutoff = DateTime.UtcNow.AddDays(-30);
        int recentBoostedCount = db.Favours.Count(f =>
            f.FavourStatus == FavourStatus.Completed &&
            !f.AntiFarmingCapped &&
            ((f.RequesterId == userA && f.ProviderId == userB) || (f.RequesterId == userB && f.ProviderId == userA)) &&
            (f.CompletedAt ?? f.UpdatedAt ?? f.CreatedAt) >= cutoff);

        return recentBoostedCount >= MaxBoostedFavoursPerPairIn30Days;
    }

    private FavourResponse ToResponse(Favour favour)
    {
        bool capped = favour.FavourStatus == FavourStatus.Completed
            ? favour.AntiFarmingCapped
            : IsPairAntiFarmingCapped(favour.RequesterId, favour.ProviderId);
        return new FavourResponse(favour, capped);
    }

    public IEnumerable<FavourResponse> GetUserFavours(int userId)
    {
        return db.Favours
            .Where(f => f.RequesterId == userId || f.ProviderId == userId)
            .Select(ToResponse)
            .ToList();
    }

    public FavourResponse GetFavourById(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (favour.FavourStatus != FavourStatus.Completed && !favour.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to view this favour.");
        return ToResponse(favour);
    }

    public async Task<FavourResponse> CreateFavourDraftAsync(int requesterId, int providerId, string title, string description, List<ExchangeItemRequest> requestedItems, CancellationToken cancellationToken = default)
    {
        if (requesterId == providerId)
            throw new InvalidOperationException("Requester and Provider cannot be the same user.");
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Favour title is required.", nameof(title));
        if (requestedItems == null || requestedItems.Count == 0)
            throw new ArgumentException("At least one requested item is required.", nameof(requestedItems));

        User requester = db.GetUserById(requesterId) ?? throw new InvalidOperationException($"User with ID '{requesterId}' does not exist.");
        User provider = db.GetUserById(providerId) ?? throw new InvalidOperationException($"User with ID '{providerId}' does not exist.");

        List<ExchangeItem> hydratedItems = new();
        int nextItemId = 1;
        foreach (var req in requestedItems)
        {
            if (string.IsNullOrWhiteSpace(req.Title))
                throw new ArgumentException("Requested item title is required.");

            Skill skill = db.GetSkillById(req.SkillId)
                ?? throw new InvalidOperationException($"Skill with ID '{req.SkillId}' does not exist.");

            if (skill.UserId != provider.Id)
                throw new InvalidOperationException($"Skill '{skill.Name}' (ID {skill.Id}) does not belong to provider '{provider.Username}'.");

            hydratedItems.Add(new ExchangeItem
            {
                Id = nextItemId++,
                Title = req.Title.Trim(),
                SkillId = skill.Id,
                Skill = skill,
                ProviderId = provider.Id,
                Provider = provider,
                Note = req.Note ?? string.Empty,
                Deadline = req.Deadline,
                IsCompleted = false,
                Active = false
            });
        }

        AiFavourValuationResult valuation = await ai.EvaluateFavourAsync(title.Trim(), description ?? string.Empty, hydratedItems, cancellationToken);
        for (int i = 0; i < hydratedItems.Count; i++)
        {
            int pts = i < valuation.RequestedItemPoints.Count ? valuation.RequestedItemPoints[i] : 10;
            hydratedItems[i].Points = Math.Max(0, pts);
        }

        Favour favour = new Favour
        {
            RequesterId = requesterId,
            Requester = requester,
            ProviderId = providerId,
            Provider = provider,
            Title = title.Trim(),
            Description = description ?? string.Empty,
            RequestedItems = hydratedItems,
            AiBonusPoints = Math.Max(0, valuation.BonusPoints),
            ExtraBonusPoints = 0,
            FavourStatus = FavourStatus.Draft,
            CreatedAt = DateTime.UtcNow
        };

        db.Favours.Add(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse UpdateFavourDraft(int favourId, int userId, int? extraBonusPoints, string? title, string? description)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserRequester(userId))
            throw new UnauthorizedAccessException("Only the requester can update a favour draft.");
        if (favour.FavourStatus != FavourStatus.Draft)
            throw new InvalidOperationException("Only favours in the 'Draft' status can be edited.");

        if (extraBonusPoints.HasValue)
        {
            int maxExtraBonus = Math.Min(favour.BaseAiPoints * 2, AbsoluteMaxExtraBonusPoints);
            if (extraBonusPoints.Value < 0 || extraBonusPoints.Value > maxExtraBonus)
                throw new InvalidOperationException($"ExtraBonusPoints must be between 0 and {maxExtraBonus} (capped at min(2 * BaseAiPoints, {AbsoluteMaxExtraBonusPoints})).");
            favour.ExtraBonusPoints = extraBonusPoints.Value;
        }

        if (title != null)
        {
            if (string.IsNullOrWhiteSpace(title))
                throw new ArgumentException("Favour title cannot be empty.", nameof(title));
            favour.Title = title.Trim();
        }

        if (description != null)
            favour.Description = description;

        favour.UpdatedAt = DateTime.UtcNow;
        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse SubmitFavour(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserRequester(userId))
            throw new UnauthorizedAccessException("Only the requester can submit a favour.");
        if (favour.FavourStatus != FavourStatus.Draft)
            throw new InvalidOperationException("Only favours in the 'Draft' status can be submitted.");

        if (favour.Requester.FavourPoints < favour.TotalFavourPoints)
            throw new InvalidOperationException($"Insufficient FavourPoints. Required: {favour.TotalFavourPoints}, available: {favour.Requester.FavourPoints}.");

        // Escrow deduction
        favour.Requester.FavourPoints -= favour.TotalFavourPoints;
        favour.Requester.UpdatedAt = DateTime.UtcNow;
        favour.FavourStatus = FavourStatus.Requested;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Users.Update(favour.Requester);
        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse CancelFavour(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserRequester(userId))
            throw new UnauthorizedAccessException("Only the requester can cancel a favour.");

        if (favour.FavourStatus == FavourStatus.Draft)
        {
            favour.FavourStatus = FavourStatus.Canceled;
        }
        else if (favour.FavourStatus == FavourStatus.Requested)
        {
            // Refund escrowed FavourPoints
            favour.Requester.FavourPoints += favour.TotalFavourPoints;
            favour.Requester.UpdatedAt = DateTime.UtcNow;
            db.Users.Update(favour.Requester);
            favour.FavourStatus = FavourStatus.Canceled;
        }
        else
        {
            throw new InvalidOperationException($"Favour in '{favour.FavourStatus}' status cannot be cancelled. Only 'Draft' or 'Requested' favours can be cancelled.");
        }

        favour.UpdatedAt = DateTime.UtcNow;
        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse AcceptFavour(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserProvider(userId))
            throw new UnauthorizedAccessException("Only the provider can accept a favour.");
        if (favour.FavourStatus != FavourStatus.Requested)
            throw new InvalidOperationException("Only favours in the 'Requested' status can be accepted.");

        favour.FavourStatus = FavourStatus.Accepted;
        foreach (var item in favour.RequestedItems)
            item.Active = true;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse RejectFavour(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserProvider(userId))
            throw new UnauthorizedAccessException("Only the provider can reject a favour.");
        if (favour.FavourStatus != FavourStatus.Requested)
            throw new InvalidOperationException("Only favours in the 'Requested' status can be rejected.");

        // Refund escrowed FavourPoints to requester
        favour.Requester.FavourPoints += favour.TotalFavourPoints;
        favour.Requester.UpdatedAt = DateTime.UtcNow;
        favour.FavourStatus = FavourStatus.Rejected;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Users.Update(favour.Requester);
        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse CompleteFavourItem(int favourId, int itemId, int userId)
    {
        return SetFavourItemCompletion(favourId, itemId, userId, targetCompleted: true);
    }

    public FavourResponse UncompleteFavourItem(int favourId, int itemId, int userId)
    {
        return SetFavourItemCompletion(favourId, itemId, userId, targetCompleted: false);
    }

    private FavourResponse SetFavourItemCompletion(int favourId, int itemId, int userId, bool targetCompleted)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserProvider(userId))
            throw new UnauthorizedAccessException("Only the provider can update favour items.");
        if (favour.FavourStatus is not (FavourStatus.Accepted or FavourStatus.Refuted) || favour.IsProviderCompleted)
            throw new InvalidOperationException("Favour items can only be updated while the favour is Accepted or Refuted and proof has not been submitted.");

        ExchangeItem item = favour.RequestedItems.FirstOrDefault(i => i.Id == itemId)
            ?? throw new InvalidOperationException($"No item found with ID {itemId} in this favour.");

        if (targetCompleted && item.IsCompleted)
            throw new InvalidOperationException("This item has already been completed.");
        if (!targetCompleted && !item.IsCompleted)
            throw new InvalidOperationException("This item is not currently completed.");

        item.IsCompleted = targetCompleted;
        item.UpdatedAt = DateTime.UtcNow;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public async Task<FavourResponse> CompleteFavourAsync(int favourId, int userId, List<IFormFile>? files, List<string>? links, string? note, CancellationToken cancellationToken = default)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserProvider(userId))
            throw new UnauthorizedAccessException("Only the provider can submit completion proof for a favour.");
        if (favour.FavourStatus is not (FavourStatus.Accepted or FavourStatus.Refuted) || favour.IsProviderCompleted)
            throw new InvalidOperationException("Completion proof can only be submitted while the favour is Accepted or Refuted.");
        if (!favour.AllRequestedItemsCompleted)
            throw new InvalidOperationException("All requested items must be completed before submitting proof.");

        List<string> cleanLinks = ProofValidator.ValidateAndNormalize(files, links);
        AiProofEvaluationResult aiResult = await ai.EvaluateProofAsync(favour.Description, favour.RequestedItems, files, cleanLinks, note, cancellationToken);

        // Threshold gate BEFORE persisting
        if (aiResult.Score < MinAiCompletionScore)
            throw new InvalidOperationException($"Proof rejected by AI (score: {aiResult.Score:F1}%). Minimum required is 50%. Feedback: {aiResult.Summary}");

        // Re-check state after awaiting async AI call to guard against concurrent updates
        if (favour.FavourStatus is not (FavourStatus.Accepted or FavourStatus.Refuted) || favour.IsProviderCompleted)
            throw new InvalidOperationException("Completion proof can only be submitted while the favour is Accepted or Refuted.");

        favour.ProofLinks = cleanLinks;
        favour.ProofNote = (note ?? string.Empty).Trim();
        favour.CompletionScore = aiResult.Score;
        favour.CompletionScoreNote = aiResult.Summary;
        favour.IsProviderCompleted = true;
        favour.RefuteReason = string.Empty;
        favour.FavourStatus = FavourStatus.PendingVerification;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse VerifyFavourCompletion(int favourId, int userId)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserRequester(userId))
            throw new UnauthorizedAccessException("Only the requester can verify favour completion.");
        if (favour.FavourStatus != FavourStatus.PendingVerification)
            throw new InvalidOperationException("Favour can only be verified when in the 'PendingVerification' status.");

        favour.AntiFarmingCapped = IsPairAntiFarmingCapped(favour.RequesterId, favour.ProviderId);

        double effective = favour.TotalFavourPoints * (favour.CompletionScore / 100.0);
        int awardedFavour;
        int awardedReputation;

        if (!favour.AntiFarmingCapped)
        {
            awardedFavour = (int)Math.Round(effective * 1.5, MidpointRounding.AwayFromZero);
            awardedReputation = (int)Math.Round(effective * 2.0, MidpointRounding.AwayFromZero);
        }
        else
        {
            awardedFavour = (int)Math.Round(effective, MidpointRounding.AwayFromZero);
            awardedReputation = (int)Math.Round(effective, MidpointRounding.AwayFromZero);
        }

        favour.Provider.FavourPoints += awardedFavour;
        favour.Provider.ReputationScore += awardedReputation;
        favour.Provider.UpdatedAt = DateTime.UtcNow;

        favour.AwardedFavourPoints = awardedFavour;
        favour.AwardedReputationPoints = awardedReputation;
        favour.RequesterVerified = true;
        favour.FavourStatus = FavourStatus.Completed;
        favour.CompletedAt = DateTime.UtcNow;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Users.Update(favour.Provider);
        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }

    public FavourResponse RefuteFavourCompletion(int favourId, int userId, string? reason)
    {
        Favour favour = db.GetFavourById(favourId) ?? throw new InvalidOperationException($"No favour found with ID {favourId}.");
        if (!favour.IsUserRequester(userId))
            throw new UnauthorizedAccessException("Only the requester can refute favour completion.");
        if (favour.FavourStatus != FavourStatus.PendingVerification)
            throw new InvalidOperationException("Favour can only be refuted when in the 'PendingVerification' status.");

        favour.IsProviderCompleted = false;
        favour.RefuteReason = (reason ?? string.Empty).Trim();
        favour.FavourStatus = FavourStatus.Refuted;
        favour.UpdatedAt = DateTime.UtcNow;

        db.Favours.Update(favour);
        db.SaveChanges();
        return ToResponse(favour);
    }
}
