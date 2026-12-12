using SkillSwap.DTOs;

namespace SkillSwap.Services;

public interface IExchangeService
{
    public IEnumerable<ExchangeResponse> GetUserExchanges(int userId);
    public ExchangeResponse GetExchangeById(int exchangeId, int userId);
    public Task<ExchangeResponse> CreateExchangeAsync(string Title, int offerorId, int offereeId, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> CounterExchangeAsync(int exchangeId, int userId, string Title, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> AcceptExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> RejectExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> CompleteExchangeAsync(int exchangeId, int userId, List<IFormFile>? files, List<string>? links, string? note, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> CancelExchangeAsync(int exchangeId, int userId, CancellationToken cancellationToken = default);

    public ExchangeResponse CompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);
    public ExchangeResponse UncompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);

    public Task<ExchangeResponse> VerifyExchangeCompletionAsync(int exchangeId, int userId, CancellationToken cancellationToken = default);
    public Task<ExchangeResponse> RefuteExchangeCompletionAsync(int exchangeId, int userId, string? reason, CancellationToken cancellationToken = default);
}
