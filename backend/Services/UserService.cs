using System.ComponentModel.DataAnnotations;
using SkillSwap.Data;
using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public class UserService(DataManager db) : IUserService
{
    public MyProfileResponse GetMyProfile(int userId)
    {
        User user = db.GetUserById(userId)
            ?? throw new InvalidOperationException($"User with ID '{userId}' does not exist.");

        var (completedExchanges, completedFavours, offeredSkills, wantedSkills, reviews, portfolio) = BuildProfileData(user, sanitizeEmail: false);
        return new MyProfileResponse(user, completedExchanges, completedFavours, offeredSkills, wantedSkills, reviews, portfolio);
    }

    public MyProfileResponse UpdateMyProfile(int userId, string? username, string? bio)
    {
        User user = db.GetUserById(userId)
            ?? throw new InvalidOperationException($"User with ID '{userId}' does not exist.");

        if (username != null)
        {
            string trimmedUsername = username.Trim();
            if (string.IsNullOrWhiteSpace(trimmedUsername))
                throw new ValidationException("Username cannot be empty.");
            if (trimmedUsername.Length > 50)
                throw new ValidationException("Username cannot exceed 50 characters.");
            user.Username = trimmedUsername;
        }

        if (bio != null)
        {
            string trimmedBio = bio.Trim();
            if (trimmedBio.Length > 500)
                throw new ValidationException("Bio cannot exceed 500 characters.");
            user.Bio = trimmedBio;
        }

        user.UpdatedAt = DateTime.UtcNow;
        db.Users.Update(user);
        db.SaveChanges();

        return GetMyProfile(userId);
    }

    public PublicUserProfileResponse GetPublicProfile(int userId)
    {
        User user = db.GetUserById(userId)
            ?? throw new InvalidOperationException($"User with ID '{userId}' does not exist.");

        var (completedExchanges, completedFavours, offeredSkills, wantedSkills, reviews, portfolio) = BuildProfileData(user, sanitizeEmail: true);
        return new PublicUserProfileResponse(user, completedExchanges, completedFavours, offeredSkills, wantedSkills, reviews, portfolio);
    }

    public IEnumerable<PortfolioItemResponse> GetUserPortfolio(int userId)
    {
        if (db.GetUserById(userId) == null)
            throw new InvalidOperationException($"User with ID '{userId}' does not exist.");

        return BuildPortfolio(userId);
    }

    public IEnumerable<LeaderboardEntryResponse> GetLeaderboard(string? category = null, int limit = 20)
    {
        int clampedLimit = Math.Clamp(limit, 1, 100);
        IEnumerable<User> users = db.Users.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(category))
        {
            string trimmedCategory = category.Trim();
            var matchingUserIds = db.Skills
                .Where(s => s.ListingType == ListingType.Offered &&
                            s.Category != null &&
                            s.Category.Name.Equals(trimmedCategory, StringComparison.OrdinalIgnoreCase))
                .Select(s => s.UserId)
                .ToHashSet();

            users = users.Where(u => matchingUserIds.Contains(u.Id));
        }

        var rankedUsers = users
            .OrderByDescending(u => u.ReputationScore)
            .ThenByDescending(u => u.Rating)
            .ThenByDescending(u => u.RatingCount)
            .ThenBy(u => u.Id)
            .Take(clampedLimit)
            .ToList();

        List<LeaderboardEntryResponse> leaderboard = new();
        for (int i = 0; i < rankedUsers.Count; i++)
        {
            User u = rankedUsers[i];
            int completedExchanges = db.Exchanges.Count(e => e.IsCompleted && e.IsUserInvolved(u.Id));
            int completedFavoursAsProvider = db.Favours.Count(f => f.IsCompleted && f.ProviderId == u.Id);

            string? primaryCategory = db.Skills
                .Where(s => s.UserId == u.Id && s.ListingType == ListingType.Offered && s.Category != null)
                .GroupBy(s => s.Category.Name)
                .OrderByDescending(g => g.Count())
                .ThenBy(g => g.Key, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.Key)
                .FirstOrDefault();

            leaderboard.Add(new LeaderboardEntryResponse
            {
                Rank = i + 1,
                UserId = u.Id,
                Username = u.Username,
                ReputationScore = u.ReputationScore,
                Rating = u.Rating,
                RatingCount = u.RatingCount,
                CompletedTasksCount = completedExchanges + completedFavoursAsProvider,
                PrimaryCategory = primaryCategory
            });
        }

        return leaderboard;
    }

    private (int CompletedExchanges, int CompletedFavours, List<SkillResponse> OfferedSkills, List<SkillResponse> WantedSkills, List<ReviewResponse> Reviews, List<PortfolioItemResponse> Portfolio)
        BuildProfileData(User user, bool sanitizeEmail)
    {
        var userSkills = db.Skills.Where(s => s.UserId == user.Id).ToList();

        List<SkillResponse> offeredSkills = userSkills
            .Where(s => s.ListingType == ListingType.Offered)
            .Select(s => ToSkillResponse(s, sanitizeEmail))
            .ToList();

        List<SkillResponse> wantedSkills = userSkills
            .Where(s => s.ListingType == ListingType.Wanted)
            .Select(s => ToSkillResponse(s, sanitizeEmail))
            .ToList();

        List<ReviewResponse> reviews = db.Reviews
            .Where(r => r.RevieweeId == user.Id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewResponse(r))
            .ToList();

        List<PortfolioItemResponse> portfolio = BuildPortfolio(user.Id);
        int completedExchanges = db.Exchanges.Count(e => e.IsCompleted && e.IsUserInvolved(user.Id));
        int completedFavours = db.Favours.Count(f => f.IsCompleted && f.ProviderId == user.Id);

        return (completedExchanges, completedFavours, offeredSkills, wantedSkills, reviews, portfolio);
    }

    private static SkillResponse ToSkillResponse(Skill skill, bool sanitizeEmail)
    {
        var dto = new SkillResponse(skill);
        if (sanitizeEmail)
            dto.User = string.Empty;
        return dto;
    }

    private List<PortfolioItemResponse> BuildPortfolio(int userId)
    {
        List<PortfolioItemResponse> items = new();

        foreach (var exchange in db.Exchanges.Where(e => e.IsCompleted && e.IsUserInvolved(userId)))
        {
            bool isOfferor = exchange.IsUserOfferor(userId);
            User partner = isOfferor ? exchange.Offeree : exchange.Offeror;
            List<ExchangeItem> deliveredItems = isOfferor ? exchange.OfferedItems : exchange.RequestedItems;

            items.Add(new PortfolioItemResponse
            {
                SourceType = "Exchange",
                SourceId = exchange.Id,
                Title = exchange.Title,
                PartnerId = partner.Id,
                PartnerUsername = partner.Username,
                Skills = deliveredItems.Select(i => i.Skill.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
                Categories = deliveredItems.Where(i => i.Skill.Category != null).Select(i => i.Skill.Category.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
                PointsEarned = isOfferor ? exchange.OfferorAwardedPoints : exchange.OffereeAwardedPoints,
                CompletionScore = isOfferor ? exchange.OfferorCompletionScore : exchange.OffereeCompletionScore,
                AiSummary = isOfferor ? exchange.OfferorCompletionScoreNote : exchange.OffereeCompletionScoreNote,
                ProofLinks = new List<string>(isOfferor ? exchange.OfferorProofLinks : exchange.OffereeProofLinks),
                CompletedAt = exchange.CompletedAt ?? exchange.UpdatedAt ?? exchange.CreatedAt
            });
        }

        foreach (var favour in db.Favours.Where(f => f.IsCompleted && f.ProviderId == userId))
        {
            items.Add(new PortfolioItemResponse
            {
                SourceType = "Favour",
                SourceId = favour.Id,
                Title = favour.Title,
                PartnerId = favour.Requester.Id,
                PartnerUsername = favour.Requester.Username,
                Skills = favour.RequestedItems.Select(i => i.Skill.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
                Categories = favour.RequestedItems.Where(i => i.Skill.Category != null).Select(i => i.Skill.Category.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
                PointsEarned = favour.AwardedReputationPoints,
                CompletionScore = favour.CompletionScore,
                AiSummary = favour.CompletionScoreNote,
                ProofLinks = new List<string>(favour.ProofLinks),
                CompletedAt = favour.CompletedAt ?? favour.UpdatedAt ?? favour.CreatedAt
            });
        }

        return items.OrderByDescending(p => p.CompletedAt).ToList();
    }
}
