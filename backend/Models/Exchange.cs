using System.Text.Json.Serialization;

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

    public int ExchangeId { get; set; }
    [JsonIgnore]
    public Exchange? Exchange { get; set; }

    public int SkillId { get; set; }
    [JsonIgnore]
    public Skill? Skill { get; set; }

    public int ProviderId { get; set; }
    [JsonIgnore]
    public User? Provider { get; set; }

    public string Description { get; set; } = string.Empty;
    public int Points { get; set; }
    public DateTime Deadline { get; set; }

    public bool IsCompleted { get; set; }
    public bool Active { get; set; } = true;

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
    public User? Offeror { get; set; }
    [JsonIgnore]
    public User? Offeree { get; set; }

    public List<int> OfferedItemIds { get; set; } = new();
    public List<int> RequestedItemIds { get; set; } = new();

    [JsonIgnore]
    public List<ExchangeItem> OfferedItems { get; set; } = new();
    [JsonIgnore]
    public List<ExchangeItem> RequestedItems { get; set; } = new();

    [JsonIgnore]
    public int TotalOfferedPoints => OfferedItems.Where(i => i.Active).Sum(i => i.Points);

    [JsonIgnore]
    public int TotalRequestedPoints => RequestedItems.Where(i => i.Active).Sum(i => i.Points);

    public Status ExchangeStatus { get; set; } = Status.Offered;

    [JsonIgnore]
    public bool Active => ExchangeStatus is Status.Offered or Status.Accepted;

    public bool Countered { get; set; } = false;
    public int CounterNumber { get; set; } = 0;
    public int LastProposedById { get; set; }

    public bool OfferorAcceptance { get; set; } = true;
    public bool OffereeAcceptance { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public void Validate()
    {
        if (OfferorId == OffereeId)
            throw new InvalidOperationException("Offeror and Offeree cannot be the same user.");
    }
}
