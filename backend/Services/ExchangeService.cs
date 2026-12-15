using SkillSwap.DTOs;
using SkillSwap.Email;
using SkillSwap.Email.EmailModels;
using SkillSwap.Models;
using SkillSwap.Data;
using SkillSwap.AI;
using SkillSwap.AI.DTOs;

namespace SkillSwap.Services;

public class ExchangeService(DataManager db, IAiService ai, IEmailService email) : IExchangeService
{
    private const double MinAiCompletionScore = 50.0;

    private static List<string> ExtractItemTitles(List<ExchangeItem> items) =>
        items.Select(i => !string.IsNullOrWhiteSpace(i.Title) ? i.Title : (i.Skill?.Name ?? string.Empty))
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .ToList();

    public async Task<ExchangeResponse> AcceptExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can accept an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be accepted because it is not in the 'Offered' status.");

        exchange.ExchangeStatus = Status.Accepted;
        exchange.OffereeAcceptance = true;
        foreach (var item in exchange.OfferedItems)
            item.Active = true;
        foreach (var item in exchange.RequestedItems)
            item.Active = true;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Update(exchange);
        db.SaveChanges();

        string actionUrl = $"/exchanges/{exchange.Id}";
        await email.SendEmailAsync(
            exchange.Offeror.Email,
            $"{exchange.Offeree.Username} accepted your exchange: {exchange.Title}",
            new ExchangeAcceptedOfferor
            {
                RecipientName = exchange.Offeror.Username,
                OtherPartyName = exchange.Offeree.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                TotalOfferedPoints = exchange.TotalOfferedPoints,
                TotalRequestedPoints = exchange.TotalRequestedPoints,
                ActionUrl = actionUrl
            },
            cancellationToken);

        await email.SendEmailAsync(
            exchange.Offeree.Email,
            $"You accepted an exchange with {exchange.Offeror.Username}: {exchange.Title}",
            new ExchangeAcceptedOfferee
            {
                RecipientName = exchange.Offeree.Username,
                OtherPartyName = exchange.Offeror.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                TotalOfferedPoints = exchange.TotalOfferedPoints,
                TotalRequestedPoints = exchange.TotalRequestedPoints,
                ActionUrl = actionUrl
            },
            cancellationToken);

        return new ExchangeResponse(exchange);
    }

    public async Task<ExchangeResponse> CancelExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferor(userId))
            throw new UnauthorizedAccessException("You are not authorized to cancel this exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException($"This exchange cannot be cancelled because it is in the '{exchange.ExchangeStatus}' status. Only 'Offered' exchanges can be cancelled.");

        exchange.ExchangeStatus = Status.Canceled;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Update(exchange);
        db.SaveChanges();

        await email.SendEmailAsync(
            exchange.Offeror.Email,
            $"Exchange proposal canceled: {exchange.Title}",
            new ExchangeCanceledOfferor
            {
                RecipientName = exchange.Offeror.Username,
                OtherPartyName = exchange.Offeree.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                ActionUrl = "/exchanges"
            },
            cancellationToken);

        await email.SendEmailAsync(
            exchange.Offeree.Email,
            $"{exchange.Offeror.Username} withdrew their exchange proposal: {exchange.Title}",
            new ExchangeCanceledOfferee
            {
                RecipientName = exchange.Offeree.Username,
                OtherPartyName = exchange.Offeror.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                ActionUrl = "/exchanges"
            },
            cancellationToken);

        return new ExchangeResponse(exchange);
    }

    public async Task<ExchangeResponse> CompleteExchangeAsync(int exchangeId, int userId, List<IFormFile>? files, List<string>? links, string? note, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to complete this exchange.");

        bool isOfferor = exchange.IsUserOfferor(userId);
        if (exchange.ExchangeStatus is not (Status.Accepted or Status.Refuted))
            throw new InvalidOperationException("This exchange cannot receive completion proof in its current status.");

        if (isOfferor && exchange.IsOfferedCompleted)
            throw new InvalidOperationException("You have already submitted completion proof for your side of this exchange.");
        if (!isOfferor && exchange.IsRequestedCompleted)
            throw new InvalidOperationException("You have already submitted completion proof for your side of this exchange.");

        if (isOfferor && !exchange.AllOfferedItemsCompleted)
            throw new InvalidOperationException("You cannot submit proof because not all offered items have been completed.");
        if (!isOfferor && !exchange.AllRequestedItemsCompleted)
            throw new InvalidOperationException("You cannot submit proof because not all requested items have been completed.");

        List<string> cleanLinks = ProofValidator.ValidateAndNormalize(files, links);
        string taskDescription = isOfferor ? exchange.OfferorDescription : exchange.OffereeDescription;
        List<ExchangeItem> items = isOfferor ? exchange.OfferedItems : exchange.RequestedItems;

        AiProofEvaluationResult aiResult = await ai.EvaluateProofAsync(taskDescription, items, files, cleanLinks, note, cancellationToken);

        // Threshold gate BEFORE mutating state or persisting
        if (aiResult.Score < MinAiCompletionScore)
            throw new InvalidOperationException($"Proof rejected by AI (score: {aiResult.Score:F1}%). Minimum required is 50%. Feedback: {aiResult.Summary}");

        // Re-check state after awaiting async AI call to guard against concurrent updates
        if (exchange.ExchangeStatus is not (Status.Accepted or Status.Refuted))
            throw new InvalidOperationException("This exchange cannot receive completion proof in its current status.");
        if ((isOfferor && exchange.IsOfferedCompleted) || (!isOfferor && exchange.IsRequestedCompleted))
            throw new InvalidOperationException("You have already submitted completion proof for your side of this exchange.");

        if (isOfferor)
        {
            exchange.OfferorProofLinks = cleanLinks;
            exchange.OfferorProofNote = (note ?? string.Empty).Trim();
            exchange.OfferorCompletionScore = aiResult.Score;
            exchange.OfferorCompletionScoreNote = aiResult.Summary;
            exchange.IsOfferedCompleted = true;
            exchange.OfferorRefuteReason = string.Empty;
        }
        else
        {
            exchange.OffereeProofLinks = cleanLinks;
            exchange.OffereeProofNote = (note ?? string.Empty).Trim();
            exchange.OffereeCompletionScore = aiResult.Score;
            exchange.OffereeCompletionScoreNote = aiResult.Summary;
            exchange.IsRequestedCompleted = true;
            exchange.OffereeRefuteReason = string.Empty;
        }

        if (exchange.IsOfferedCompleted && exchange.IsRequestedCompleted)
            exchange.ExchangeStatus = Status.PendingVerification;

        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();

        User submitter = isOfferor ? exchange.Offeror : exchange.Offeree;
        User partner = isOfferor ? exchange.Offeree : exchange.Offeror;
        string proofNote = (note ?? string.Empty).Trim();
        string actionUrl = $"/exchanges/{exchange.Id}";

        await email.SendEmailAsync(
            submitter.Email,
            $"Proof submitted and passed AI review ({aiResult.Score:0.#}%): {exchange.Title}",
            new ExchangeProofSubmittedSubmitter
            {
                RecipientName = submitter.Username,
                OtherPartyName = partner.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                AiCompletionScore = aiResult.Score,
                AiSummary = aiResult.Summary,
                ProofLinks = new List<string>(cleanLinks),
                ProofNote = proofNote,
                ActionUrl = actionUrl
            },
            cancellationToken);

        await email.SendEmailAsync(
            partner.Email,
            $"{submitter.Username} submitted proof for {exchange.Title}",
            new ExchangeProofSubmittedPartner
            {
                RecipientName = partner.Username,
                OtherPartyName = submitter.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                AiCompletionScore = aiResult.Score,
                AiSummary = aiResult.Summary,
                ProofLinks = new List<string>(cleanLinks),
                ProofNote = proofNote,
                ActionUrl = actionUrl
            },
            cancellationToken);

        if (exchange.ExchangeStatus == Status.PendingVerification)
        {
            await email.SendEmailAsync(
                exchange.Offeror.Email,
                $"Both sides submitted proof for {exchange.Title}. Time to verify!",
                new ExchangeVerificationStarted
                {
                    RecipientName = exchange.Offeror.Username,
                    OtherPartyName = exchange.Offeree.Username,
                    ExchangeId = exchange.Id,
                    ExchangeTitle = exchange.Title,
                    YourAiScore = exchange.OfferorCompletionScore,
                    PartnerAiScore = exchange.OffereeCompletionScore,
                    ActionUrl = actionUrl
                },
                cancellationToken);

            await email.SendEmailAsync(
                exchange.Offeree.Email,
                $"Both sides submitted proof for {exchange.Title}. Time to verify!",
                new ExchangeVerificationStarted
                {
                    RecipientName = exchange.Offeree.Username,
                    OtherPartyName = exchange.Offeror.Username,
                    ExchangeId = exchange.Id,
                    ExchangeTitle = exchange.Title,
                    YourAiScore = exchange.OffereeCompletionScore,
                    PartnerAiScore = exchange.OfferorCompletionScore,
                    ActionUrl = actionUrl
                },
                cancellationToken);
        }

        return new ExchangeResponse(exchange);
    }

    public async Task<ExchangeResponse> CounterExchangeAsync(
        int exchangeId,
        int userId,
        string Title,
        List<ExchangeItemRequest> offeredItems,
        List<ExchangeItemRequest> requestedItems,
        string offerorDescription,
        string offereeDescription,
        CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can counter an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be countered because it is not in the 'Offered' status.");

        // Swapped roles: original offeree is now the counter-offeror; original offeror is the counter-offeree
        List<ExchangeItem> hydratedOffered = BuildHydratedItems(offeredItems, exchange.Offeree);
        List<ExchangeItem> hydratedRequested = BuildHydratedItems(requestedItems, exchange.Offeror);

        string resolvedTitle = string.IsNullOrWhiteSpace(Title) ? exchange.Title : Title.Trim();
        AiExchangeValuationResult valuation = await ai.EvaluateExchangeAsync(
            resolvedTitle,
            offerorDescription ?? string.Empty,
            hydratedOffered,
            offereeDescription ?? string.Empty,
            hydratedRequested,
            cancellationToken);

        // Re-check status after awaiting async AI call to guard against concurrent counter/cancel/accept
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be countered because it is no longer in the 'Offered' status.");

        ApplyExchangeValuation(hydratedOffered, hydratedRequested, valuation);

        Exchange counterExchange = Exchange.CounterExchange(
            exchange,
            resolvedTitle,
            hydratedOffered,
            hydratedRequested,
            offerorDescription ?? string.Empty,
            offereeDescription ?? string.Empty);

        counterExchange.OfferorBonusPoints = Math.Max(0, valuation.OfferorBonusPoints);
        counterExchange.OffereeBonusPoints = Math.Max(0, valuation.OffereeBonusPoints);

        exchange.ExchangeStatus = Status.Countered;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Add(counterExchange);
        db.Exchanges.Update(exchange);
        db.SaveChanges();

        List<string> offeredTitles = ExtractItemTitles(counterExchange.OfferedItems);
        List<string> requestedTitles = ExtractItemTitles(counterExchange.RequestedItems);
        string counterUrl = $"/exchanges/{counterExchange.Id}";

        await email.SendEmailAsync(
            counterExchange.Offeror.Email,
            $"Counter-offer #{counterExchange.CounterNumber} sent to {counterExchange.Offeree.Username}: {counterExchange.Title}",
            new ExchangeCounteredOfferor
            {
                RecipientName = counterExchange.Offeror.Username,
                OtherPartyName = counterExchange.Offeree.Username,
                ExchangeId = counterExchange.Id,
                ExchangeTitle = counterExchange.Title,
                ParentExchangeId = counterExchange.ParentExchangeId,
                CounterNumber = counterExchange.CounterNumber,
                OfferorDescription = counterExchange.OfferorDescription,
                OffereeDescription = counterExchange.OffereeDescription,
                OfferedSkillTitles = new List<string>(offeredTitles),
                RequestedSkillTitles = new List<string>(requestedTitles),
                TotalOfferedPoints = counterExchange.TotalOfferedPoints,
                TotalRequestedPoints = counterExchange.TotalRequestedPoints,
                ActionUrl = counterUrl
            },
            cancellationToken);

        await email.SendEmailAsync(
            counterExchange.Offeree.Email,
            $"{counterExchange.Offeror.Username} sent Counter #{counterExchange.CounterNumber}: {counterExchange.Title}",
            new ExchangeCounteredOfferee
            {
                RecipientName = counterExchange.Offeree.Username,
                OtherPartyName = counterExchange.Offeror.Username,
                ExchangeId = counterExchange.Id,
                ExchangeTitle = counterExchange.Title,
                ParentExchangeId = counterExchange.ParentExchangeId,
                CounterNumber = counterExchange.CounterNumber,
                OfferorDescription = counterExchange.OfferorDescription,
                OffereeDescription = counterExchange.OffereeDescription,
                OfferedSkillTitles = new List<string>(offeredTitles),
                RequestedSkillTitles = new List<string>(requestedTitles),
                TotalOfferedPoints = counterExchange.TotalOfferedPoints,
                TotalRequestedPoints = counterExchange.TotalRequestedPoints,
                ActionUrl = counterUrl
            },
            cancellationToken);

        return new ExchangeResponse(counterExchange);
    }

    private static void ApplyExchangeValuation(
        List<ExchangeItem> offeredItems,
        List<ExchangeItem> requestedItems,
        AiExchangeValuationResult valuation)
    {
        for (int i = 0; i < offeredItems.Count; i++)
        {
            int pts = i < valuation.OfferedItemPoints.Count ? valuation.OfferedItemPoints[i] : 10;
            offeredItems[i].Points = Math.Max(0, pts);
        }
        for (int i = 0; i < requestedItems.Count; i++)
        {
            int pts = i < valuation.RequestedItemPoints.Count ? valuation.RequestedItemPoints[i] : 10;
            requestedItems[i].Points = Math.Max(0, pts);
        }
    }

    private List<ExchangeItem> BuildHydratedItems(List<ExchangeItemRequest> requests, User provider)
    {
        if (requests == null || requests.Count == 0)
            throw new ArgumentException("At least one item is required.");

        List<ExchangeItem> items = new();
        foreach (var req in requests)
        {
            if (string.IsNullOrWhiteSpace(req.Title))
                throw new ArgumentException("Exchange item title is required.");

            Skill skill = db.GetSkillById(req.SkillId)
                ?? throw new InvalidOperationException($"Skill with ID '{req.SkillId}' does not exist.");

            if (skill.UserId != provider.Id)
                throw new InvalidOperationException($"Skill '{skill.Name}' (ID {skill.Id}) does not belong to user '{provider.Username}'.");

            items.Add(new ExchangeItem
            {
                Title = req.Title.Trim(),
                SkillId = skill.Id,
                Skill = skill,
                ProviderId = provider.Id,
                Provider = provider,
                Note = req.Note ?? string.Empty,
                Deadline = req.Deadline,
                IsCompleted = false,
                Active = true
            });
        }

        return items;
    }

    public async Task<ExchangeResponse> CreateExchangeAsync(
        string Title,
        int offerorId,
        int offereeId,
        List<ExchangeItemRequest> offeredItems,
        List<ExchangeItemRequest> requestedItems,
        string offerorDescription,
        string offereeDescription,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(Title))
            throw new ArgumentException("Exchange title is required.", nameof(Title));
        if (offerorId == offereeId)
            throw new InvalidOperationException("Offeror and Offeree cannot be the same user.");

        User offeror = db.GetUserById(offerorId) ?? throw new InvalidOperationException($"User with ID '{offerorId}' does not exist.");
        User offeree = db.GetUserById(offereeId) ?? throw new InvalidOperationException($"User with ID '{offereeId}' does not exist.");

        List<ExchangeItem> hydratedOffered = BuildHydratedItems(offeredItems, offeror);
        List<ExchangeItem> hydratedRequested = BuildHydratedItems(requestedItems, offeree);
        Exchange.RenumberExchangeItems(hydratedOffered, hydratedRequested);

        AiExchangeValuationResult valuation = await ai.EvaluateExchangeAsync(
            Title.Trim(),
            offerorDescription ?? string.Empty,
            hydratedOffered,
            offereeDescription ?? string.Empty,
            hydratedRequested,
            cancellationToken);

        ApplyExchangeValuation(hydratedOffered, hydratedRequested, valuation);

        Exchange exchange = new Exchange
        {
            Title = Title.Trim(),
            OfferorId = offerorId,
            OffereeId = offereeId,
            Offeror = offeror,
            Offeree = offeree,
            OfferedItems = hydratedOffered,
            RequestedItems = hydratedRequested,
            OfferorDescription = offerorDescription ?? string.Empty,
            OffereeDescription = offereeDescription ?? string.Empty,
            ExchangeStatus = Status.Offered,
            Counter = false,
            CounterNumber = 0,
            ParentExchangeId = 0,
            OfferorAcceptance = true,
            OffereeAcceptance = false,
            OfferorBonusPoints = Math.Max(0, valuation.OfferorBonusPoints),
            OffereeBonusPoints = Math.Max(0, valuation.OffereeBonusPoints)
        };

        db.Exchanges.Add(exchange);
        db.SaveChanges();

        List<string> offeredTitles = ExtractItemTitles(exchange.OfferedItems);
        List<string> requestedTitles = ExtractItemTitles(exchange.RequestedItems);
        string exchangeUrl = $"/exchanges/{exchange.Id}";

        await email.SendEmailAsync(
            offeror.Email,
            $"Exchange proposal sent to {offeree.Username}: {exchange.Title}",
            new ExchangeProposedOfferor
            {
                RecipientName = offeror.Username,
                OtherPartyName = offeree.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                OfferorDescription = exchange.OfferorDescription,
                OffereeDescription = exchange.OffereeDescription,
                OfferedSkillTitles = new List<string>(offeredTitles),
                RequestedSkillTitles = new List<string>(requestedTitles),
                TotalOfferedPoints = exchange.TotalOfferedPoints,
                TotalRequestedPoints = exchange.TotalRequestedPoints,
                ActionUrl = exchangeUrl
            },
            cancellationToken);

        await email.SendEmailAsync(
            offeree.Email,
            $"{offeror.Username} proposed a skill exchange: {exchange.Title}",
            new ExchangeProposedOfferee
            {
                RecipientName = offeree.Username,
                OtherPartyName = offeror.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                OfferorDescription = exchange.OfferorDescription,
                OffereeDescription = exchange.OffereeDescription,
                OfferedSkillTitles = new List<string>(offeredTitles),
                RequestedSkillTitles = new List<string>(requestedTitles),
                TotalOfferedPoints = exchange.TotalOfferedPoints,
                TotalRequestedPoints = exchange.TotalRequestedPoints,
                ActionUrl = exchangeUrl
            },
            cancellationToken);

        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse GetExchangeById(int exchangeId, int userId)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (exchange.ExchangeStatus != Status.Completed && !exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to view this exchange.");
        return new ExchangeResponse(exchange);
    }

    public IEnumerable<ExchangeResponse> GetUserExchanges(int userId)
    {
        var exchanges = db.Exchanges.Where(e => e.OfferorId == userId || e.OffereeId == userId).ToList();
        return exchanges.Select(e => new ExchangeResponse(e));
    }

    public async Task<ExchangeResponse> RejectExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can reject an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be rejected because it is not in the 'Offered' status.");

        exchange.ExchangeStatus = Status.Rejected;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Update(exchange);
        db.SaveChanges();

        await email.SendEmailAsync(
            exchange.Offeror.Email,
            $"{exchange.Offeree.Username} declined your exchange proposal: {exchange.Title}",
            new ExchangeRejected
            {
                RecipientName = exchange.Offeror.Username,
                OtherPartyName = exchange.Offeree.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                ActionUrl = $"/exchanges/{exchange.Id}"
            },
            cancellationToken);

        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse CompleteExchangeItem(int exchangeId, int exchangeItemId, int userId)
    {
        return SetExchangeItemCompletion(exchangeId, exchangeItemId, userId, targetCompleted: true);
    }

    public ExchangeResponse UncompleteExchangeItem(int exchangeId, int exchangeItemId, int userId)
    {
        return SetExchangeItemCompletion(exchangeId, exchangeItemId, userId, targetCompleted: false);
    }

    private ExchangeResponse SetExchangeItemCompletion(int exchangeId, int exchangeItemId, int userId, bool targetCompleted)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to update items in this exchange.");

        bool isOfferor = exchange.IsUserOfferor(userId);
        bool sideSubmitted = isOfferor ? exchange.IsOfferedCompleted : exchange.IsRequestedCompleted;

        if (exchange.ExchangeStatus is not (Status.Accepted or Status.Refuted))
            throw new InvalidOperationException("Exchange items can only be updated while the exchange is Accepted or Refuted.");
        if (sideSubmitted)
            throw new InvalidOperationException("You cannot modify item completion after submitting proof for your side.");

        ExchangeItem item = exchange.OfferedItems.Concat(exchange.RequestedItems).FirstOrDefault(i => i.Id == exchangeItemId)
            ?? throw new InvalidOperationException($"No exchange item found with ID {exchangeItemId} in this exchange.");

        if (item.ProviderId != userId)
            throw new UnauthorizedAccessException("You are not authorized to update this item as you are not the provider.");

        if (targetCompleted && item.IsCompleted)
            throw new InvalidOperationException("This item has already been completed.");
        if (!targetCompleted && !item.IsCompleted)
            throw new InvalidOperationException("This item is not currently completed.");

        item.IsCompleted = targetCompleted;
        item.UpdatedAt = DateTime.UtcNow;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

    public async Task<ExchangeResponse> VerifyExchangeCompletionAsync(int exchangeId, int userId, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to verify this exchange.");
        if (exchange.ExchangeStatus != Status.PendingVerification)
            throw new InvalidOperationException("This exchange can only be verified when in the 'PendingVerification' status.");

        bool isOfferor = exchange.IsUserOfferor(userId);
        if (isOfferor)
        {
            if (exchange.OfferorsOk)
                throw new InvalidOperationException("You have already verified the other party's work.");
            exchange.OfferorsOk = true;
        }
        else
        {
            if (exchange.OffereesOk)
                throw new InvalidOperationException("You have already verified the other party's work.");
            exchange.OffereesOk = true;
        }

        bool bothVerified = exchange.OfferorsOk && exchange.OffereesOk;
        if (bothVerified)
        {
            int offerorEarned = (int)Math.Round(exchange.TotalOfferedPoints * (exchange.OfferorCompletionScore / 100.0), MidpointRounding.AwayFromZero);
            int offereeEarned = (int)Math.Round(exchange.TotalRequestedPoints * (exchange.OffereeCompletionScore / 100.0), MidpointRounding.AwayFromZero);

            exchange.OfferorAwardedPoints = offerorEarned;
            exchange.OffereeAwardedPoints = offereeEarned;
            exchange.ExchangeStatus = Status.Completed;
            exchange.CompletedAt = DateTime.UtcNow;

            exchange.Offeror.ReputationScore += offerorEarned;
            exchange.Offeror.FavourPoints += offerorEarned;
            exchange.Offeror.UpdatedAt = DateTime.UtcNow;
            db.Users.Update(exchange.Offeror);

            exchange.Offeree.ReputationScore += offereeEarned;
            exchange.Offeree.FavourPoints += offereeEarned;
            exchange.Offeree.UpdatedAt = DateTime.UtcNow;
            db.Users.Update(exchange.Offeree);
        }

        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();

        string actionUrl = $"/exchanges/{exchange.Id}";
        if (bothVerified)
        {
            await email.SendEmailAsync(
                exchange.Offeror.Email,
                $"Exchange completed (+{exchange.OfferorAwardedPoints} pts): {exchange.Title}",
                new ExchangeCompleted
                {
                    RecipientName = exchange.Offeror.Username,
                    OtherPartyName = exchange.Offeree.Username,
                    ExchangeId = exchange.Id,
                    ExchangeTitle = exchange.Title,
                    AiCompletionScore = exchange.OfferorCompletionScore,
                    AwardedPoints = exchange.OfferorAwardedPoints,
                    NewReputationScore = exchange.Offeror.ReputationScore,
                    NewFavourPoints = exchange.Offeror.FavourPoints,
                    ActionUrl = actionUrl
                },
                cancellationToken);

            await email.SendEmailAsync(
                exchange.Offeree.Email,
                $"Exchange completed (+{exchange.OffereeAwardedPoints} pts): {exchange.Title}",
                new ExchangeCompleted
                {
                    RecipientName = exchange.Offeree.Username,
                    OtherPartyName = exchange.Offeror.Username,
                    ExchangeId = exchange.Id,
                    ExchangeTitle = exchange.Title,
                    AiCompletionScore = exchange.OffereeCompletionScore,
                    AwardedPoints = exchange.OffereeAwardedPoints,
                    NewReputationScore = exchange.Offeree.ReputationScore,
                    NewFavourPoints = exchange.Offeree.FavourPoints,
                    ActionUrl = actionUrl
                },
                cancellationToken);
        }
        else
        {
            User verifier = isOfferor ? exchange.Offeror : exchange.Offeree;
            User verifiedPartner = isOfferor ? exchange.Offeree : exchange.Offeror;

            await email.SendEmailAsync(
                verifiedPartner.Email,
                $"{verifier.Username} verified your work on {exchange.Title}",
                new ExchangeVerifiedPartner
                {
                    RecipientName = verifiedPartner.Username,
                    OtherPartyName = verifier.Username,
                    ExchangeId = exchange.Id,
                    ExchangeTitle = exchange.Title,
                    WaitingOnYourVerification = true,
                    ActionUrl = actionUrl
                },
                cancellationToken);
        }

        return new ExchangeResponse(exchange);
    }

    public async Task<ExchangeResponse> RefuteExchangeCompletionAsync(int exchangeId, int userId, string? reason, CancellationToken cancellationToken = default)
    {
        Exchange exchange = db.GetExchangeById(exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to refute this exchange.");
        if (exchange.ExchangeStatus != Status.PendingVerification)
            throw new InvalidOperationException("This exchange can only be refuted when in the 'PendingVerification' status.");

        // Partial refutation: reset only the refuted party's side
        bool isOfferor = exchange.IsUserOfferor(userId);
        string cleanReason = (reason ?? string.Empty).Trim();
        if (isOfferor)
        {
            exchange.IsRequestedCompleted = false;
            exchange.OfferorsOk = false;
            exchange.OffereeRefuteReason = cleanReason;
        }
        else
        {
            exchange.IsOfferedCompleted = false;
            exchange.OffereesOk = false;
            exchange.OfferorRefuteReason = cleanReason;
        }

        exchange.ExchangeStatus = Status.Refuted;
        exchange.UpdatedAt = DateTime.UtcNow;

        db.Exchanges.Update(exchange);
        db.SaveChanges();

        User refuter = isOfferor ? exchange.Offeror : exchange.Offeree;
        User refutedUser = isOfferor ? exchange.Offeree : exchange.Offeror;

        await email.SendEmailAsync(
            refutedUser.Email,
            $"Action needed: {refuter.Username} refuted your submission for {exchange.Title}",
            new ExchangeRefuted
            {
                RecipientName = refutedUser.Username,
                OtherPartyName = refuter.Username,
                ExchangeId = exchange.Id,
                ExchangeTitle = exchange.Title,
                RefuteReason = cleanReason,
                ActionUrl = $"/exchanges/{exchange.Id}"
            },
            cancellationToken);

        return new ExchangeResponse(exchange);
    }
}
