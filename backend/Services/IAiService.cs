using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface IAiService
{
    AiExchangeValuationResult EvaluateExchange(
        string title,
        string offerorDescription,
        List<ExchangeItem> offeredItems,
        string offereeDescription,
        List<ExchangeItem> requestedItems);

    AiFavourValuationResult EvaluateFavour(
        string title,
        string description,
        List<ExchangeItem> requestedItems);

    AiProofEvaluationResult EvaluateProof(
        string taskDescription,
        List<ExchangeItem> items,
        List<IFormFile>? files,
        List<string>? links,
        string? note);
}
