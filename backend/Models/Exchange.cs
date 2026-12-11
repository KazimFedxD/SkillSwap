using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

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
            throw new ValidationException("ExchangeItem title is required.");
        if (SkillId <= 0)
            throw new ValidationException("ExchangeItem SkillId must be a positive integer.");
        if (ProviderId <= 0)
            throw new ValidationException("ExchangeItem ProviderId must be a positive integer.");
        if (Points < 0)
            throw new ValidationException("Points cannot be negative.");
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
    public bool AllOfferedItemsCompleted => OfferedItems.Count > 0 && OfferedItems.All(i => i.IsCompleted);
    [JsonIgnore]
    public bool AllRequestedItemsCompleted => RequestedItems.Count > 0 && RequestedItems.All(i => i.IsCompleted);

    public string OfferorDescription { get; set; } = string.Empty; // Description of what offeror is offering
    public string OffereeDescription { get; set; } = string.Empty; // Description of what offeror is requesting from offeree

    public int OfferorBonusPoints { get; set; } = 0; // Additional points given by AI after reading description
    public int OffereeBonusPoints { get; set; } = 0;

    [JsonIgnore]
    public int TotalOfferedPoints => OfferedItems.Sum(i => i.Points) + OfferorBonusPoints;

    [JsonIgnore]
    public int TotalRequestedPoints => RequestedItems.Sum(i => i.Points) + OffereeBonusPoints;

    public Status ExchangeStatus { get; set; } = Status.Offered;

    [JsonIgnore]
    public bool IsCompleted => ExchangeStatus == Status.Completed;

    public bool IsOfferedCompleted { get; set; } = false;
    public bool IsRequestedCompleted { get; set; } = false;

    public double OfferorCompletionScore { get; set; } = 0.0;
    public double OffereeCompletionScore { get; set; } = 0.0;
    public string OfferorCompletionScoreNote { get; set; } = string.Empty;
    public string OffereeCompletionScoreNote { get; set; } = string.Empty;

    public List<string> OfferorProofLinks { get; set; } = new();
    public string OfferorProofNote { get; set; } = string.Empty;
    public List<string> OffereeProofLinks { get; set; } = new();
    public string OffereeProofNote { get; set; } = string.Empty;

    public string OfferorRefuteReason { get; set; } = string.Empty; // Reason why Offeree refuted Offeror's work
    public string OffereeRefuteReason { get; set; } = string.Empty; // Reason why Offeror refuted Offeree's work

    public int OfferorAwardedPoints { get; set; } = 0;
    public int OffereeAwardedPoints { get; set; } = 0;

    [JsonIgnore]
    public bool Active => ExchangeStatus is Status.Offered or Status.Accepted or Status.PendingVerification or Status.Refuted;

    public bool Counter { get; set; } = false;
    public int CounterNumber { get; set; } = 0;
    public int ParentExchangeId { get; set; }

    public bool OfferorAcceptance { get; set; } = true;
    public bool OffereeAcceptance { get; set; } = false;

    public bool OfferorsOk { get; set; } = false; // Offeror has verified Offeree's work
    public bool OffereesOk { get; set; } = false; // Offeree has verified Offeror's work

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public Exchange() { }

    public Exchange(string title, int offerorId, int offereeId, List<ExchangeItem> offeredItems, List<ExchangeItem> requestedItems, string offerorDescription, string offereeDescription)
    {
        Title = title;
        OfferorId = offerorId;
        OffereeId = offereeId;
        OfferedItems = offeredItems ?? new List<ExchangeItem>();
        RequestedItems = requestedItems ?? new List<ExchangeItem>();
        RenumberExchangeItems(OfferedItems, RequestedItems);
        OfferorDescription = offerorDescription;
        OffereeDescription = offereeDescription;
        Validate();
    }

    public static void RenumberExchangeItems(List<ExchangeItem> offeredItems, List<ExchangeItem> requestedItems)
    {
        int nextId = 1;
        if (offeredItems != null)
        {
            foreach (var item in offeredItems)
                item.Id = nextId++;
        }
        if (requestedItems != null)
        {
            foreach (var item in requestedItems)
                item.Id = nextId++;
        }
    }

    public static Exchange CounterExchange(
        Exchange originalExchange,
        string title,
        List<ExchangeItem> newOfferedItems,
        List<ExchangeItem> newRequestedItems,
        string offerorDescription,
        string offereeDescription)
    {
        var offered = newOfferedItems ?? new List<ExchangeItem>();
        var requested = newRequestedItems ?? new List<ExchangeItem>();
        RenumberExchangeItems(offered, requested);

        var counter = new Exchange
        {
            Title = string.IsNullOrWhiteSpace(title) ? originalExchange.Title : title.Trim(),
            OfferorId = originalExchange.OffereeId, // The original offeree becomes the new offeror
            OffereeId = originalExchange.OfferorId, // The original offeror becomes the new offeree
            Offeror = originalExchange.Offeree,
            Offeree = originalExchange.Offeror,
            OfferedItems = offered,
            RequestedItems = requested,
            OfferorDescription = offerorDescription,
            OffereeDescription = offereeDescription,
            OfferorBonusPoints = 0,
            OffereeBonusPoints = 0,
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
        if (string.IsNullOrWhiteSpace(Title))
            throw new ValidationException("Exchange title is required.");
        if (OfferorId <= 0)
            throw new ValidationException("OfferorId must be a positive integer.");
        if (OffereeId <= 0)
            throw new ValidationException("OffereeId must be a positive integer.");
        if (OfferorId == OffereeId)
            throw new InvalidOperationException("Offeror and Offeree cannot be the same user.");
        if (OfferedItems == null || OfferedItems.Count == 0)
            throw new ValidationException("At least one offered item is required.");
        if (RequestedItems == null || RequestedItems.Count == 0)
            throw new ValidationException("At least one requested item is required.");
        if (OfferorBonusPoints < 0 || OffereeBonusPoints < 0)
            throw new ValidationException("Bonus points cannot be negative.");
        foreach (var item in OfferedItems)
            item.Validate();
        foreach (var item in RequestedItems)
            item.Validate();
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
