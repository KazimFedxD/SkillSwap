using System.Text.Json.Serialization;
using SkillSwap.DTOs;

namespace SkillSwap.Models;

public enum Status
{
    Offered,
    Countered,
    Accepted,
    Rejected,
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
    public bool Active => ExchangeStatus is Status.Offered or Status.Accepted;

    public bool Counter { get; set; } = false;
    public int CounterNumber { get; set; } = 0;
    public int ParentExchangeId { get; set; }

    public bool OfferorAcceptance { get; set; } = true;
    public bool OffereeAcceptance { get; set; } = false;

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

    public static Exchange CounterExchange(Exchange originalExchange, List<ExchangeItemRequest> newOfferedItems, List<ExchangeItemRequest> newRequestedItems, string offerorDescription, string offereeDescription) 
    => new()
       {
            Title = originalExchange.Title,
            OfferorId = originalExchange.OffereeId, // The original offeree becomes the new offeror
            OffereeId = originalExchange.OfferorId, // The original offeror becomes the new offeree
            Offeror = originalExchange.Offeree,
            Offeree = originalExchange.Offeror,
            OfferedItems = RenumberItems([.. newOfferedItems.Select((i, index) => new ExchangeItem
            {
                Id = index + 1,
                Title = i.Title,
                SkillId = i.SkillId,
                Note = i.Note,
                Deadline = i.Deadline
            })]),
            RequestedItems = RenumberItems([.. newRequestedItems.Select((i, index) => new ExchangeItem
            {
                Id = index + 1,
                Title = i.Title,
                SkillId = i.SkillId,
                Note = i.Note,
                Deadline = i.Deadline
            })]),
            OfferorDescription = offerorDescription,
            OffereeDescription = offereeDescription,
            ExchangeStatus = Status.Offered,
            Counter = true, 
            CounterNumber = originalExchange.CounterNumber + 1,
            ParentExchangeId = originalExchange.Id,
            OfferorAcceptance = true,
            OffereeAcceptance = false
        };
    
    public void Validate()
    {
        if (OfferorId == OffereeId)
            throw new InvalidOperationException("Offeror and Offeree cannot be the same user.");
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
