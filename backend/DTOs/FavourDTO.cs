using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class CreateFavourDraftRequest
{
    public int ProviderId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<ExchangeItemRequest> RequestedItems { get; set; } = new List<ExchangeItemRequest>();
}

public class UpdateFavourDraftRequest
{
    public int? ExtraBonusPoints { get; set; }
    public string? Title { get; set; }
    public string? Description { get; set; }
}

public class CompleteFavourRequest
{
    public List<IFormFile>? Files { get; set; } = new List<IFormFile>();
    public List<string>? Links { get; set; } = new List<string>();
    public string? Note { get; set; } = string.Empty;
}

public class FavourResponse
{
    public int Id { get; set; }
    public int RequesterId { get; set; }
    public int ProviderId { get; set; }
    public string RequesterUsername { get; set; } = string.Empty;
    public string ProviderUsername { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<ExchangeItemResponse> RequestedItems { get; set; } = new List<ExchangeItemResponse>();
    public int BaseAiPoints { get; set; }
    public int ExtraBonusPoints { get; set; }
    public int TotalFavourPoints { get; set; }
    public int ProviderDisplayFavourPoints { get; set; }
    public int ProviderDisplayReputationPoints { get; set; }
    public bool AntiFarmingCapped { get; set; }
    public FavourStatus FavourStatus { get; set; }
    public bool IsProviderCompleted { get; set; }
    public bool RequesterVerified { get; set; }
    public double CompletionScore { get; set; }
    public string CompletionScoreNote { get; set; } = string.Empty;
    public List<string> ProofLinks { get; set; } = new();
    public string ProofNote { get; set; } = string.Empty;
    public string RefuteReason { get; set; } = string.Empty;
    public int AwardedFavourPoints { get; set; }
    public int AwardedReputationPoints { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public FavourResponse(Favour favour, bool? effectivePairCapped = null)
    {
        bool capped = favour.FavourStatus == FavourStatus.Completed
            ? favour.AntiFarmingCapped
            : (effectivePairCapped ?? favour.AntiFarmingCapped);

        Id = favour.Id;
        RequesterId = favour.RequesterId;
        ProviderId = favour.ProviderId;
        RequesterUsername = favour.Requester.Username;
        ProviderUsername = favour.Provider.Username;
        Title = favour.Title;
        Description = favour.Description;
        RequestedItems = favour.RequestedItems.Select(i => new ExchangeItemResponse(i)).ToList();
        BaseAiPoints = favour.BaseAiPoints;
        ExtraBonusPoints = favour.ExtraBonusPoints;
        TotalFavourPoints = favour.TotalFavourPoints;
        AntiFarmingCapped = capped;
        ProviderDisplayFavourPoints = capped
            ? favour.TotalFavourPoints
            : (int)Math.Round(favour.TotalFavourPoints * 1.5, MidpointRounding.AwayFromZero);
        ProviderDisplayReputationPoints = capped
            ? favour.TotalFavourPoints
            : favour.TotalFavourPoints * 2;
        FavourStatus = favour.FavourStatus;
        IsProviderCompleted = favour.IsProviderCompleted;
        RequesterVerified = favour.RequesterVerified;
        CompletionScore = favour.CompletionScore;
        CompletionScoreNote = favour.CompletionScoreNote;
        ProofLinks = new List<string>(favour.ProofLinks);
        ProofNote = favour.ProofNote;
        RefuteReason = favour.RefuteReason;
        AwardedFavourPoints = favour.AwardedFavourPoints;
        AwardedReputationPoints = favour.AwardedReputationPoints;
        CreatedAt = favour.CreatedAt;
        UpdatedAt = favour.UpdatedAt;
        CompletedAt = favour.CompletedAt;
    }
}
