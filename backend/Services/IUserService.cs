using SkillSwap.DTOs;

namespace SkillSwap.Services;

public interface IUserService
{
    MyProfileResponse GetMyProfile(int userId);
    MyProfileResponse UpdateMyProfile(int userId, string? username, string? bio);
    PublicUserProfileResponse GetPublicProfile(int userId);
    IEnumerable<PortfolioItemResponse> GetUserPortfolio(int userId);
    IEnumerable<LeaderboardEntryResponse> GetLeaderboard(string? category = null, int limit = 20);
}
