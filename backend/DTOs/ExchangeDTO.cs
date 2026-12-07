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
    public string OferrorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;


}

public class ExchangeResponse
{
    public int Id { get; set; }
    public string OfferorEmail { get; set; }
    public string OffereeEmail { get; set; }
    public List<ExchangeItemResponse> OfferedItems { get; set; } = new List<ExchangeItemResponse>();
    public List<ExchangeItemResponse> RequestedItems { get; set; } = new List<ExchangeItemResponse>();
    public int TotalOfferedPoints { get; set; }
    public int TotalRequestedPoints { get; set; }
    public Status ExchangeStatus { get; set; }
    public bool Counter { get; set; }
    public int CounterNumber { get; set; }
    public int ParentExchangeId { get; set; }
    public bool OfferorAcceptance { get; set; }
    public bool OffereeAcceptance { get; set; }

    public ExchangeResponse(Exchange exchange)
    {
        Id = exchange.Id;
        OfferorEmail = exchange.Offeror.Email;
        OffereeEmail = exchange.Offeree.Email;
        OfferedItems = exchange.OfferedItems.Select(i => new ExchangeItemResponse(i)).ToList();
        RequestedItems = exchange.RequestedItems.Select(i => new ExchangeItemResponse(i)).ToList();
        TotalOfferedPoints = exchange.TotalOfferedPoints;
        TotalRequestedPoints = exchange.TotalRequestedPoints;
        ExchangeStatus = exchange.ExchangeStatus;
        Counter = exchange.Counter;
        CounterNumber = exchange.CounterNumber;
        ParentExchangeId = exchange.ParentExchangeId;
        OfferorAcceptance = exchange.OfferorAcceptance;
        OffereeAcceptance = exchange.OffereeAcceptance;
    }
}

public class ExchangeItemResponse
{
    public int Id { get; set; }
    public string SkillName { get; set; }
    public string ProviderEmail { get; set; }

    public ExchangeItemResponse(ExchangeItem item)
    {
        Id = item.Id;
        SkillName = item.Skill.Name;
        ProviderEmail = item.Provider.Email;
    }
}

public class CounterExchangeRequest
{
    public int ParentExchangeId { get; set; }
    public string Title { get; set; } = string.Empty;
    public List<ExchangeItemRequest> OfferedItems { get; set; } = new List<ExchangeItemRequest>();
    public List<ExchangeItemRequest> RequestedItems { get; set; } = new List<ExchangeItemRequest>();
    public string OferrorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;
}