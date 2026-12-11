using System.Text.Json.Serialization;
using SkillSwap.DTOs;

namespace SkillSwap.Models;

public enum Status
{
    Offered,
    Countered,
    Accepted,
    Rejected,
    PendingVerification,
    Refuted,
    Completed,
    Canceled
}

public class ExchangeItem : IEntity
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;

    public int SkillId { get; set; }
    [JsonIgnore]
    public Skill Skill { get; set; } = null!;

    public int ProviderId { get; set; }
    [JsonIgnore]
    public User Provider { get; set; } = null!;

    public string Note { get; set; } = string.Empty;
    public int Points { get; set; }
    public DateTime Deadline { get; set; }

    public bool IsCompleted { get; set; }    
    public bool Active { get; set; }

    

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Title))
            throw new ArgumentException("ExchangeItem title is required.");
        if (Points < 0)
            throw new ArgumentException("Points cannot be negative.");
    }
}

public class Exchange : IEntity
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;

    public int OfferorId { get; set; }
    public int OffereeId { get; set; }

    [JsonIgnore]
    public User Offeror { get; set; } = null!;
    [JsonIgnore]
    public User Offeree { get; set; } = null!;

    public List<ExchangeItem> OfferedItems { get; set; } = new List<ExchangeItem>();
    public List<ExchangeItem> RequestedItems { get; set; } = new List<ExchangeItem>();
    [JsonIgnore]
    public bool AllOfferedItemsCompleted => OfferedItems.All(i => i.IsCompleted);
    [JsonIgnore]
    public bool AllRequestedItemsCompleted => RequestedItems.All(i => i.IsCompleted);

    public string OfferorDescription { get; set; } = string.Empty; // Description of what offeror is offering
    public string OffereeDescription { get; set; } = string.Empty; // Description of what offeror is requesting from offeree

    public int OfferorBonusPoints { get; set; } = 0; // Additional points given by AI After Reading Description
    public int OffereeBonusPoints { get; set; } = 0; 

    [JsonIgnore]
    public int TotalOfferedPoints => OfferedItems.Sum(i => i.Points) + OfferorBonusPoints;

    [JsonIgnore]
    public int TotalRequestedPoints => RequestedItems.Sum(i => i.Points) + OffereeBonusPoints;

    public Status ExchangeStatus { get; set; } = Status.Offered;

    [JsonIgnore]
    public bool IsCompleted => ExchangeStatus == Status.Completed;
    
    public bool IsOfferedCompleted {get; set;} = false;
    public bool IsRequestedCompleted {get; set;} = false;

    public double OfferorCompletionScore {get; set;} = 0.0;
    public double OffereeCompletionScore {get; set;} = 0.0;
    public string OfferorCompletionScoreNote {get; set;} = string.Empty;
    public string OffereeCompletionScoreNote {get; set;} = string.Empty;

    [JsonIgnore]
    public bool Active => ExchangeStatus is Status.Offered or Status.Accepted;

    public bool Counter { get; set; } = false;
    public int CounterNumber { get; set; } = 0;
    public int ParentExchangeId { get; set; }

    public bool OfferorAcceptance { get; set; } = true;
    public bool OffereeAcceptance { get; set; } = false;

    public bool OfferorsOk { get; set; } = false;
    public bool OffereesOk { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public Exchange() { }
    public Exchange(string title, int offerorId, int offereeId, List<ExchangeItem> offeredItems, List<ExchangeItem> requestedItems, string offerorDescription, string offereeDescription)
    {

        Title = title;
        OfferorId = offerorId;
        OffereeId = offereeId;
        OfferedItems = RenumberItems(offeredItems);
        RequestedItems = RenumberItems(requestedItems);
        OfferorDescription = offerorDescription;
        OffereeDescription = offereeDescription;
        Validate();
    }

    private static List<ExchangeItem> RenumberItems(List<ExchangeItem> items)
    {
        if (items == null)
            return new List<ExchangeItem>();

        for (int index = 0; index < items.Count; index++)
            items[index].Id = index + 1;

        return items;
    }

    public static Exchange CounterExchange(
        Exchange originalExchange,
        string title,
        List<ExchangeItem> newOfferedItems,
        List<ExchangeItem> newRequestedItems,
        string offerorDescription,
        string offereeDescription)
    {
        var counter = new Exchange
        {
            Title = string.IsNullOrWhiteSpace(title) ? originalExchange.Title : title.Trim(),
            OfferorId = originalExchange.OffereeId, // The original offeree becomes the new offeror
            OffereeId = originalExchange.OfferorId, // The original offeror becomes the new offeree
            Offeror = originalExchange.Offeree,
            Offeree = originalExchange.Offeror,
            OfferedItems = RenumberItems(newOfferedItems),
            RequestedItems = RenumberItems(newRequestedItems),
            OfferorDescription = offerorDescription,
            OffereeDescription = offereeDescription,
            OfferorBonusPoints = originalExchange.OffereeBonusPoints,
            OffereeBonusPoints = originalExchange.OfferorBonusPoints,
            ExchangeStatus = Status.Offered,
            Counter = true,
            CounterNumber = originalExchange.CounterNumber + 1,
            ParentExchangeId = originalExchange.Id,
            OfferorAcceptance = true,
            OffereeAcceptance = false
        };
        counter.Validate();
        return counter;
    }

    public void Validate()
    {
        if (OfferorId == OffereeId)
            throw new InvalidOperationException("Offeror and Offeree cannot be the same user.");
        foreach (var item in OfferedItems)
            item.Validate();
        foreach (var item in RequestedItems)
            item.Validate();
    }

    public void CompleteExchange()
    {
        if (ExchangeStatus != Status.Accepted)
            throw new InvalidOperationException("Exchange can only be completed if it is in the Accepted status.");
        foreach (var item in OfferedItems)
            if (!item.IsCompleted)
                throw new InvalidOperationException("All offered items must be completed before the exchange can be completed.");
        foreach (var item in RequestedItems)
            if (!item.IsCompleted)
                throw new InvalidOperationException("All requested items must be completed before the exchange can be completed.");
        ExchangeStatus = Status.Completed;
    }

    public bool IsUserInvolved(int userId) => userId == OfferorId || userId == OffereeId;
    public bool IsUserInvolved(User user) => user.Id == OfferorId || user.Id == OffereeId;
    public bool IsUserOfferor(int userId) => userId == OfferorId;
    public bool IsUserOfferee(int userId) => userId == OffereeId;
    public bool IsUserOfferor(User user) => user.Id == OfferorId;
    public bool IsUserOfferee(User user) => user.Id == OffereeId;
    public bool IsSkillInvolved(int skillId) => OfferedItems.Any(i => i.SkillId == skillId) || RequestedItems.Any(i => i.SkillId == skillId);
    public bool IsSkillInvolved(Skill skill) => OfferedItems.Any(i => i.SkillId == skill.Id) || RequestedItems.Any(i => i.SkillId == skill.Id);
    public bool IsSkillOffered(int skillId) => OfferedItems.Any(i => i.SkillId == skillId);
    public bool IsSkillOffered(Skill skill) => OfferedItems.Any(i => i.SkillId == skill.Id);
    public bool IsSkillRequested(int skillId) => RequestedItems.Any(i => i.SkillId == skillId);
    public bool IsSkillRequested(Skill skill) => RequestedItems.Any(i => i.SkillId == skill.Id);
}
