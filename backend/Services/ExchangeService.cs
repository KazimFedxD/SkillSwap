using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class ExchangeService(DataManager db) : IExchangeService
{
    // Implement methods for creating, updating, and retrieving exchanges and exchange items
    public ExchangeResponse AcceptExchange(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can accept an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be accepted because it is not in the 'Offered' status.");
        exchange.ExchangeStatus = Status.Accepted;
        exchange.OffereeAcceptance = true;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.Exchanges.Update(exchange);
        db.SaveChanges();
        return new ExchangeResponse(exchange);

    }

    public ExchangeResponse CancelExchange(int exchangeId, int userId)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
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


    public ExchangeResponse CompleteExchange(int exchangeId, int userId, List<IFormFile> files, List<string>? links, string? note)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to complete this exchange.");
        if (exchange.ExchangeStatus != Status.Accepted)
            throw new InvalidOperationException("This exchange cannot be completed because it is not in the 'Accepted' status.");
        if (exchange.IsUserOfferor(userId) && exchange.AllOfferedItemsCompleted == false)
            throw new InvalidOperationException("You cannot complete the exchange because not all offered items have been completed.");
        if (exchange.IsUserOfferee(userId) && exchange.AllRequestedItemsCompleted == false)
            throw new InvalidOperationException("You cannot complete the exchange because not all requested items have been completed.");

        // Here you send the files and links to AI to get scoring and summary

        int score = 85; // Example score from AI
        string summary = "The Frontend didn't have Proper 3d Designs";

        exchange.ExchangeStatus = Status.Completed;
        exchange.UpdatedAt = DateTime.UtcNow;
        if (exchange.IsUserOfferor(userId))
        {
            exchange.OfferorCompletionScore = score;
            exchange.OfferorCompletionScoreNote = summary;
        }
        else
        {
            exchange.OffereeCompletionScore = score;
            exchange.OffereeCompletionScoreNote = summary;
        }
       
        
        db.Exchanges.Update(exchange);
        db.SaveChanges();

        if (score < 50)
            throw new InvalidOperationException("The exchange could not be completed because the completion score was below the acceptable threshold.");
        if (exchange.IsUserOfferor(userId))
        {
            exchange.IsOfferedCompleted = true;
        }
        else
        {
            exchange.IsRequestedCompleted = true;
        }
        
        return new ExchangeResponse(exchange);        
    }


    public ExchangeResponse CounterExchange(int exchangeId,
                                                        int userId, string Title,
                                                        List<ExchangeItemRequest> offeredItems, 
                                                        List<ExchangeItemRequest> requestedItems, 
                                                        string offerorDescription, 
                                                        string offereeDescription)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can counter an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be countered because it is not in the 'Offered' status.");

        List<ExchangeItem> hydratedOffered = BuildHydratedItems(offeredItems, exchange.Offeree);
        List<ExchangeItem> hydratedRequested = BuildHydratedItems(requestedItems, exchange.Offeror);

        Exchange counterExchange = Exchange.CounterExchange(exchange, Title, hydratedOffered, hydratedRequested, offerorDescription, offereeDescription);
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

    private List<ExchangeItem> BuildHydratedItems(List<ExchangeItemRequest> requests, User provider)
    {
        List<ExchangeItem> items = (requests ?? []).Select((i, index) =>
        {
            Skill skill = db.GetSkillById(i.SkillId)
                ?? throw new InvalidOperationException($"Skill with ID '{i.SkillId}' does not exist.");

            return new ExchangeItem
            {
                Id = index + 1,
                Title = i.Title,
                SkillId = skill.Id,
                Skill = skill,
                ProviderId = provider.Id,
                Provider = provider,
                Note = i.Note,
                Deadline = i.Deadline,
                Active = true
            };
        }).ToList();

        return GivePoints(items);
    }

    public ExchangeResponse CreateExchange(string Title, int offerorId, int offereeId, List<ExchangeItemRequest> offeredItems, List<ExchangeItemRequest> requestedItems, string offerorDescription, string offereeDescription)
    {
        User offeror = db.GetUserById(offerorId) ?? throw new InvalidOperationException($"User with ID '{offerorId}' does not exist.");
        User offeree = db.GetUserById(offereeId) ?? throw new InvalidOperationException($"User with ID '{offereeId}' does not exist.");

        List<ExchangeItem> offeredItemsWithPoints = BuildHydratedItems(offeredItems, offeror);
        List<ExchangeItem> requestedItemsWithPoints = BuildHydratedItems(requestedItems, offeree);

        Exchange exchange = new Exchange
        {
            Title = Title,
            OfferorId = offerorId,
            OffereeId = offereeId,
            Offeror = offeror,
            Offeree = offeree,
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
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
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
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserOfferee(userId))
            throw new UnauthorizedAccessException("Only the offeree can reject an exchange.");
        if (exchange.ExchangeStatus != Status.Offered)
            throw new InvalidOperationException("This exchange cannot be rejected because it is not in the 'Offered' status.");
        exchange.ExchangeStatus = Status.Rejected;
        exchange.UpdatedAt = DateTime.UtcNow;
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse CompleteExchangeItem(int exchangeId, int exchangeItemId, int userId)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to complete an item in this exchange.");
        ExchangeItem item = exchange.OfferedItems.Concat(exchange.RequestedItems).FirstOrDefault(i => i.Id == exchangeItemId) ?? throw new InvalidOperationException($"No exchange item found with ID {exchangeItemId} in this exchange.");
        if (item.ProviderId != userId)
            throw new UnauthorizedAccessException("You are not authorized to complete this item as you are not the provider.");
        if (!item.Active)
            throw new InvalidOperationException("This item has already been completed or is inactive.");
        item.Active = false;
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse UncompleteExchangeItem(int exchangeId, int exchangeItemId, int userId)
    {
        Exchange exchange = db.Exchanges.FirstOrDefault(e => e.Id == exchangeId) ?? throw new InvalidOperationException($"No exchange found with ID {exchangeId}.");
        if (!exchange.IsUserInvolved(userId))
            throw new UnauthorizedAccessException("You are not authorized to uncomplete an item in this exchange.");
        ExchangeItem item = exchange.OfferedItems.Concat(exchange.RequestedItems).FirstOrDefault(i => i.Id == exchangeItemId) ?? throw new InvalidOperationException($"No exchange item found with ID {exchangeItemId} in this exchange.");
        if (item.ProviderId != userId)
            throw new UnauthorizedAccessException("You are not authorized to uncomplete this item as you are not the provider.");
        if (item.Active)
            throw new InvalidOperationException("This item is already active and cannot be uncompleted.");
        item.Active = true;
        db.SaveChanges();
        return new ExchangeResponse(exchange);
    }

    public ExchangeResponse VerifyExchangeCompletion(int exchangeId, int userId, bool isOfferor)
    {
       throw new NotImplementedException("This method is not yet implemented.");
    }
    public ExchangeResponse RefuteExchangeCompletion(int exchangeId, int userId, bool isOfferor)
    {
        throw new NotImplementedException("This method is not yet implemented.");
    }

}