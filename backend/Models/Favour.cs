using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace SkillSwap.Models;

public enum FavourStatus
{
    Draft,
    Requested,
    Accepted,
    Rejected,
    PendingVerification,
    Refuted,
    Completed,
    Canceled
}

public class Favour : IEntity
{
    public int Id { get; set; }
    public int RequesterId { get; set; }
    [JsonIgnore]
    public User Requester { get; set; } = null!;

    public int ProviderId { get; set; }
    [JsonIgnore]
    public User Provider { get; set; } = null!;

    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<ExchangeItem> RequestedItems { get; set; } = new List<ExchangeItem>();

    public int AiBonusPoints { get; set; } = 0;
    public int ExtraBonusPoints { get; set; } = 0;

    [JsonIgnore]
    public int BaseAiPoints => RequestedItems.Sum(i => i.Points) + AiBonusPoints;

    [JsonIgnore]
    public int TotalFavourPoints => BaseAiPoints + ExtraBonusPoints;

    public FavourStatus FavourStatus { get; set; } = FavourStatus.Draft;
    public bool IsProviderCompleted { get; set; } = false;
    public bool RequesterVerified { get; set; } = false;

    public double CompletionScore { get; set; } = 0.0;
    public string CompletionScoreNote { get; set; } = string.Empty;

    public List<string> ProofLinks { get; set; } = new();
    public string ProofNote { get; set; } = string.Empty;
    public string RefuteReason { get; set; } = string.Empty;

    public bool AntiFarmingCapped { get; set; } = false;
    public int AwardedFavourPoints { get; set; } = 0;
    public int AwardedReputationPoints { get; set; } = 0;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    [JsonIgnore]
    public bool AllRequestedItemsCompleted => RequestedItems.Count > 0 && RequestedItems.All(i => i.IsCompleted);

    [JsonIgnore]
    public bool IsCompleted => FavourStatus == FavourStatus.Completed;

    [JsonIgnore]
    public bool Active => FavourStatus is FavourStatus.Draft or FavourStatus.Requested or FavourStatus.Accepted or FavourStatus.PendingVerification or FavourStatus.Refuted;

    public bool IsUserInvolved(int userId) => RequesterId == userId || ProviderId == userId;
    public bool IsUserRequester(int userId) => RequesterId == userId;
    public bool IsUserProvider(int userId) => ProviderId == userId;
    public bool IsSkillInvolved(int skillId) => RequestedItems.Any(i => i.SkillId == skillId);

    public void Validate()
    {
        if (RequesterId <= 0)
            throw new ValidationException("RequesterId must be a positive integer.");
        if (ProviderId <= 0)
            throw new ValidationException("ProviderId must be a positive integer.");
        if (RequesterId == ProviderId)
            throw new InvalidOperationException("Requester and Provider cannot be the same user.");
        if (string.IsNullOrWhiteSpace(Title))
            throw new ValidationException("Favour title is required.");
        if (RequestedItems == null || RequestedItems.Count == 0)
            throw new ValidationException("At least one requested item is required.");
        if (AiBonusPoints < 0)
            throw new ValidationException("AiBonusPoints cannot be negative.");
        if (ExtraBonusPoints < 0)
            throw new ValidationException("ExtraBonusPoints cannot be negative.");

        foreach (var item in RequestedItems)
            item.Validate();
    }
}
