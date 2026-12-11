using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface IReviewService
{
    ReviewResponse CreateReview(int reviewerId, ReviewTargetType targetType, int targetId, float rating, string comment);
    IEnumerable<ReviewResponse> GetReviewsForUser(int userId);
    IEnumerable<ReviewResponse> GetReviewsForTarget(ReviewTargetType targetType, int targetId);
}
