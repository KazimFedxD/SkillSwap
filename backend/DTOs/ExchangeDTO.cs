using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class ExchangeItemRequest
{
    public string Title { get; set; } = string.Empty;
    public int SkillId { get; set; }
    public string Note { get; set; } = string.Empty;
    public DateTime Deadline { get; set; }
}

public class CreateExchangeRequest
{
    public string Title { get; set; } = string.Empty;
    public int OfferorId { get; set; }
    public int OffereeId { get; set; }
    public List<ExchangeItemRequest> OfferedItems { get; set; } = new List<ExchangeItemRequest>();
    public List<ExchangeItemRequest> RequestedItems { get; set; } = new List<ExchangeItemRequest>();
    public string OfferorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;
}

public class ExchangeResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int OfferorId { get; set; }
    public int OffereeId { get; set; }
    public string OfferorEmail { get; set; } = string.Empty;
    public string OffereeEmail { get; set; } = string.Empty;
    public string OfferorUsername { get; set; } = string.Empty;
    public string OffereeUsername { get; set; } = string.Empty;
    public List<ExchangeItemResponse> OfferedItems { get; set; } = new List<ExchangeItemResponse>();
    public List<ExchangeItemResponse> RequestedItems { get; set; } = new List<ExchangeItemResponse>();
    public string OfferorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;
    public int TotalOfferedPoints { get; set; }
    public int TotalRequestedPoints { get; set; }
    public Status ExchangeStatus { get; set; }
    public bool Counter { get; set; }
    public int CounterNumber { get; set; }
    public int ParentExchangeId { get; set; }
    public bool OfferorAcceptance { get; set; }
    public bool OffereeAcceptance { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public ExchangeResponse(Exchange exchange)
    {
        Id = exchange.Id;
        Title = exchange.Title;
        OfferorId = exchange.OfferorId;
        OffereeId = exchange.OffereeId;
        OfferorEmail = exchange.Offeror.Email;
        OffereeEmail = exchange.Offeree.Email;
        OfferorUsername = exchange.Offeror.Username;
        OffereeUsername = exchange.Offeree.Username;
        OfferedItems = exchange.OfferedItems.Select(i => new ExchangeItemResponse(i)).ToList();
        RequestedItems = exchange.RequestedItems.Select(i => new ExchangeItemResponse(i)).ToList();
        OfferorDescription = exchange.OfferorDescription;
        OffereeDescription = exchange.OffereeDescription;
        TotalOfferedPoints = exchange.TotalOfferedPoints;
        TotalRequestedPoints = exchange.TotalRequestedPoints;
        ExchangeStatus = exchange.ExchangeStatus;
        Counter = exchange.Counter;
        CounterNumber = exchange.CounterNumber;
        ParentExchangeId = exchange.ParentExchangeId;
        OfferorAcceptance = exchange.OfferorAcceptance;
        OffereeAcceptance = exchange.OffereeAcceptance;
        CreatedAt = exchange.CreatedAt;
        UpdatedAt = exchange.UpdatedAt;
    }
}

public class ExchangeItemResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int SkillId { get; set; }
    public string SkillName { get; set; } = string.Empty;
    public int ProviderId { get; set; }
    public string ProviderEmail { get; set; } = string.Empty;
    public string Note { get; set; } = string.Empty;
    public int Points { get; set; }
    public DateTime Deadline { get; set; }
    public bool IsCompleted { get; set; }

    public ExchangeItemResponse(ExchangeItem item)
    {
        Id = item.Id;
        Title = item.Title;
        SkillId = item.SkillId;
        SkillName = item.Skill.Name;
        ProviderId = item.ProviderId;
        ProviderEmail = item.Provider.Email;
        Note = item.Note;
        Points = item.Points;
        Deadline = item.Deadline;
        IsCompleted = item.IsCompleted;
    }
}

public class CounterExchangeRequest
{
    public int ParentExchangeId { get; set; }
    public string Title { get; set; } = string.Empty;
    public List<ExchangeItemRequest> OfferedItems { get; set; } = new List<ExchangeItemRequest>();
    public List<ExchangeItemRequest> RequestedItems { get; set; } = new List<ExchangeItemRequest>();
    public string OfferorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;
}