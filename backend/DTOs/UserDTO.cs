using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class UpdateProfileRequest
{
    public string? Username { get; set; }
    public string? Bio { get; set; }
}

public class PortfolioItemResponse
{
    public string SourceType { get; set; } = string.Empty;
    public int SourceId { get; set; }
    public string Title { get; set; } = string.Empty;
    public int PartnerId { get; set; }
    public string PartnerUsername { get; set; } = string.Empty;
    public List<string> Skills { get; set; } = new();
    public List<string> Categories { get; set; } = new();
    public int PointsEarned { get; set; }
    public double CompletionScore { get; set; }
    public string AiSummary { get; set; } = string.Empty;
    public List<string> ProofLinks { get; set; } = new();
    public DateTime CompletedAt { get; set; }
}

public class PublicUserProfileResponse
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public int ReputationScore { get; set; }
    public float Rating { get; set; }
    public int RatingCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public int CompletedExchangesCount { get; set; }
    public int CompletedFavoursCount { get; set; }
    public List<SkillResponse> OfferedSkills { get; set; } = new();
    public List<SkillResponse> WantedSkills { get; set; } = new();
    public List<ReviewResponse> Reviews { get; set; } = new();
    public List<PortfolioItemResponse> Portfolio { get; set; } = new();

    public PublicUserProfileResponse() { }

    public PublicUserProfileResponse(
        User user,
        int completedExchangesCount,
        int completedFavoursCount,
        List<SkillResponse> offeredSkills,
        List<SkillResponse> wantedSkills,
        List<ReviewResponse> reviews,
        List<PortfolioItemResponse> portfolio)
    {
        Id = user.Id;
        Username = user.Username;
        Bio = user.Bio;
        ReputationScore = user.ReputationScore;
        Rating = user.Rating;
        RatingCount = user.RatingCount;
        CreatedAt = user.CreatedAt;
        CompletedExchangesCount = completedExchangesCount;
        CompletedFavoursCount = completedFavoursCount;
        OfferedSkills = offeredSkills;
        WantedSkills = wantedSkills;
        Reviews = reviews;
        Portfolio = portfolio;
    }
}

public class MyProfileResponse : PublicUserProfileResponse
{
    public string Email { get; set; } = string.Empty;
    public int FavourPoints { get; set; }
    public bool IsAdmin { get; set; }

    public MyProfileResponse() { }

    public MyProfileResponse(
        User user,
        int completedExchangesCount,
        int completedFavoursCount,
        List<SkillResponse> offeredSkills,
        List<SkillResponse> wantedSkills,
        List<ReviewResponse> reviews,
        List<PortfolioItemResponse> portfolio)
        : base(user, completedExchangesCount, completedFavoursCount, offeredSkills, wantedSkills, reviews, portfolio)
    {
        Email = user.Email;
        FavourPoints = user.FavourPoints;
        IsAdmin = user.IsAdmin;
    }
}

public class LeaderboardEntryResponse
{
    public int Rank { get; set; }
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public int ReputationScore { get; set; }
    public float Rating { get; set; }
    public int RatingCount { get; set; }
    public int CompletedTasksCount { get; set; }
    public string? PrimaryCategory { get; set; }
}
