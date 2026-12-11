using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface IAiService
{
    Task<AiExchangeValuationResult> EvaluateExchangeAsync(
        string title,
        string offerorDescription,
        List<ExchangeItem> offeredItems,
        string offereeDescription,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default);

    Task<AiFavourValuationResult> EvaluateFavourAsync(
        string title,
        string description,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default);

    Task<AiProofEvaluationResult> EvaluateProofAsync(
        string taskDescription,
        List<ExchangeItem> items,
        List<IFormFile>? files,
        List<string>? links,
        string? note,
        CancellationToken cancellationToken = default);
}
