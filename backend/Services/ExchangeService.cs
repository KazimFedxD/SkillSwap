using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class ExchangeService(DataManager db) : IExchangeService
{
    // Implement methods for creating, updating, and retrieving exchanges and exchange items
    public ExchangeResponse AcceptExchange(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.First(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can accept an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be accepted because it is not in the 'Offered' status.");
        exchange.ExchangeStatus = Status.Accepted;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(exchange);

    }

    public ExchangeResponse CancelExchange(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.First(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferor(userId))
            throw new UnauthorizedAccessException("You are not authorized to cancel this exchange.");  
        if (exchange.ExchangeStatus == Status.Completed || exchange.ExchangeStatus == Status.Canceled)
            throw new InvalidOperationException("This exchange has already been completed or cancelled.");
        if (exchange.ExchangeStatus == Status.Rejected)
            throw new InvalidOperationException("This exchange has already been rejected.");
        if (exchange.ExchangeStatus == Status.Countered)
            throw new InvalidOperationException("This exchange has already been countered.");
        if (exchange.ExchangeStatus == Status.Accepted)
            throw new InvalidOperationException("This exchange has already been accepted and cannot be cancelled.");
        exchange.ExchangeStatus = Status.Canceled;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse CompleteExchange(int exchangeId, int userId)
    {
        throw new NotImplementedException();
    }

    public ExchangeResponse CounterExchange(int exchangeId,
                                                        int userId, string Title,
                                                        List<ExchangeItemRequest> offeredItems, 
                                                        List<ExchangeItemRequest> requestedItems, 
                                                        string oferrorDescription, 
                                                        string offereeDescription)
    {
        Exchange exchange = db.Exchanges.First(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can counter an exchange.");
        Exchange counterExchange = Exchange.CounterExchange(exchange, offeredItems, requestedItems, oferrorDescription, offereeDescription);
        exchange.ExchangeStatus = Status.Countered;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Add(counterExchange);
        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(counterExchange);
    }

    // Temporary method to assign points to exchange items. In a real application, this would be based on AI analysis.
    private List<ExchangeItem> GivePoints(List<ExchangeItem> items)
    {
        foreach (ExchangeItem item in items)
            item.Points = 10;
        return items;
    }

    public ExchangeResponse CreateExchange(string Title, int offerorId, int offereeId, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription)
    {
        List<ExchangeItem> offeredItemsWithPoints = GivePoints(offeredItems.Select(i => new ExchangeItem
        {
            Title = i.Title,
            SkillId = i.SkillId,
            Note = i.Note,
            Deadline = i.Deadline
        }).ToList());
        List<ExchangeItem> requestedItemsWithPoints = GivePoints(requestedItems.Select(i => new ExchangeItem
        {
            Title = i.Title,
            SkillId = i.SkillId,
            Note = i.Note,
            Deadline = i.Deadline
        }).ToList());

        Exchange exchange = new Exchange
        {
            Title = Title,
            OfferorId = offerorId,
            OffereeId = offereeId,
            OfferedItems = offeredItemsWithPoints,
            RequestedItems = requestedItemsWithPoints,
            OfferorDescription = offerorDescription,
            OffereeDescription = offereeDescription,
            ExchangeStatus = Status.Offered,
            Counter = false,
            CounterNumber = 0,
            ParentExchangeId = 0, // No parent for the initial exchange
            OfferorAcceptance = true,
            OffereeAcceptance = false,
            OfferorBonusPoints = 5,
            OffereeBonusPoints = 5
        };

        db.Exchanges.Add(exchange);
        db.SaveChanges();

        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse GetExchangeById(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.First(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (exchange.ExchangeStatus != Status.Completed && !exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to view this exchange.");
        return new ExchangeResponse(exchange);
    }

    public IEnumerable<ExchangeResponse> GetUserExchanges(int userId)
    {
        var exchanges = db.Exchanges.Where(e => e.OfferorId == userId || e.OffereeId == userId).ToList();
        return exchanges.Select(e => new ExchangeResponse(e));
    }

    public ExchangeResponse RejectExchange(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.First(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can reject an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be rejected because it is not in the 'Offered' status.");
        exchange.ExchangeStatus = Status.Rejected;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

}