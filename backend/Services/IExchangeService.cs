using SkillSwap.DTOs;

namespace SkillSwap.Services;

public interface IExchangeService
{
    public IEnumerable<ExchangeResponse> GetUserExchanges(int userId);
    public ExchangeResponse GetExchangeById(int exchangeId, int userId);
    public ExchangeResponse CreateExchange(string Title, int offerorId, int offereeId, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription);
    public ExchangeResponse CounterExchange(int exchangeId, int userId, string Title, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription);
    public ExchangeResponse AcceptExchange(int exchangeId, int userId);
    public ExchangeResponse RejectExchange(int exchangeId, int userId);
    public ExchangeResponse CompleteExchange(int exchangeId, int userId, List<IFormFile>? files, List<string>? links, string? note);
    public ExchangeResponse CancelExchange(int exchangeId, int userId);

    public ExchangeResponse CompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);
    public ExchangeResponse UncompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);

    public ExchangeResponse VerifyExchangeCompletion(int exchangeId, int userId);
    public ExchangeResponse RefuteExchangeCompletion(int exchangeId, int userId, string? reason);
}
