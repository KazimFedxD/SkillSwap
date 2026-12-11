using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public class AiService : IAiService
{
    public AiExchangeValuationResult EvaluateExchange(
        string title,
        string offerorDescription,
        List<ExchangeItem> offeredItems,
        string offereeDescription,
        List<ExchangeItem> requestedItems)
    {
        // TODO: Replace stub with real LLM integration
        return new AiExchangeValuationResult
        {
            OfferedItemPoints = Enumerable.Repeat(10, offeredItems?.Count ?? 0).ToList(),
            RequestedItemPoints = Enumerable.Repeat(10, requestedItems?.Count ?? 0).ToList(),
            OfferorBonusPoints = 5,
            OffereeBonusPoints = 5,
            Note = "Stub AI valuation applied."
        };
    }

    public AiFavourValuationResult EvaluateFavour(
        string title,
        string description,
        List<ExchangeItem> requestedItems)
    {
        // TODO: Replace stub with real LLM integration
        return new AiFavourValuationResult
        {
            RequestedItemPoints = Enumerable.Repeat(10, requestedItems?.Count ?? 0).ToList(),
            BonusPoints = 5,
            Note = "Stub AI valuation applied."
        };
    }

    public AiProofEvaluationResult EvaluateProof(
        string taskDescription,
        List<ExchangeItem> items,
        List<IFormFile>? files,
        List<string>? links,
        string? note)
    {
        // TODO: Replace stub with real LLM integration
        return new AiProofEvaluationResult
        {
            Score = 85.0,
            Summary = "Stub AI proof evaluation passed."
        };
    }
}
