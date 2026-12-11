using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface IExchangeService
{
    // User can only retrieve exchanges they are involved in (either as offeror or offeree)
    // User can only retrieve an exchange if they are involved in it
    public IEnumerable<ExchangeResponse> GetUserExchanges(int userId); 
    //returns null if the exchange does not exist or if the user is not involved in it
    public ExchangeResponse GetExchangeById(int exchangeId, int userId); 
    public ExchangeResponse CreateExchange(string Title, int offerorId, int offereeId, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription);

    // Counter switches the roles of offeror and offeree, and creates a new exchange with the same parent exchange ID
    // The new exchange will have the same parent exchange ID as the original exchange, and the counter number will be incremented by 1
    // The original exchange will have its status set to "Countered" and will no longer be active
    // The user can only counter an exchange if they are the offeree of the original exchange, and the original exchange is still active and has not been accepted or rejected
    public ExchangeResponse CounterExchange(int exchangeId, int userId, string Title, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription);
    public ExchangeResponse AcceptExchange(int exchangeId, int userId);
    public ExchangeResponse RejectExchange(int exchangeId, int userId);
    public ExchangeResponse CompleteExchange(int exchangeId, int userId, List<IFormFile> files, List<string>? links, string? note);
    public ExchangeResponse CancelExchange(int exchangeId, int userId);

    public ExchangeResponse CompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);
    public ExchangeResponse UncompleteExchangeItem(int exchangeId, int exchangeItemId, int userId);

    public ExchangeResponse VerifyExchangeCompletion(int exchangeId, int userId, bool isOfferor);
    public ExchangeResponse RefuteExchangeCompletion(int exchangeId, int userId, bool isOfferor);


}