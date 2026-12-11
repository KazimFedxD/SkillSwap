using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public class AiService : IAiService
{
    public async Task<AiExchangeValuationResult> EvaluateExchangeAsync(
        string title,
        string offerorDescription,
        List<ExchangeItem> offeredItems,
        string offereeDescription,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default)
    {
        // TODO: Replace stub with real async LLM integration
        await Task.CompletedTask;

        return new AiExchangeValuationResult
        {
            OfferedItemPoints = Enumerable.Repeat(10, offeredItems?.Count ?? 0).ToList(),
            RequestedItemPoints = Enumerable.Repeat(10, requestedItems?.Count ?? 0).ToList(),
            OfferorBonusPoints = 5,
            OffereeBonusPoints = 5,
            Note = "Stub AI valuation applied."
        };
    }

    public async Task<AiFavourValuationResult> EvaluateFavourAsync(
        string title,
        string description,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default)
    {
        // TODO: Replace stub with real async LLM integration
        await Task.CompletedTask;

        return new AiFavourValuationResult
        {
            RequestedItemPoints = Enumerable.Repeat(10, requestedItems?.Count ?? 0).ToList(),
            BonusPoints = 5,
            Note = "Stub AI valuation applied."
        };
    }

    public async Task<AiProofEvaluationResult> EvaluateProofAsync(
        string taskDescription,
        List<ExchangeItem> items,
        List<IFormFile>? files,
        List<string>? links,
        string? note,
        CancellationToken cancellationToken = default)
    {
        // TODO: Replace stub with real async LLM integration
        await Task.CompletedTask;

        return new AiProofEvaluationResult
        {
            Score = 85.0,
            Summary = "Stub AI proof evaluation passed."
        };
    }
}
