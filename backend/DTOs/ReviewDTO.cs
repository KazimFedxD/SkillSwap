using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class CreateReviewRequest
{
    public ReviewTargetType TargetType { get; set; }
    public int TargetId { get; set; }
    public float Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
}

public class ReviewResponse
{
    public int Id { get; set; }
    public ReviewTargetType TargetType { get; set; }
    public int TargetId { get; set; }
    public int ReviewerId { get; set; }
    public string ReviewerUsername { get; set; } = string.Empty;
    public int RevieweeId { get; set; }
    public string RevieweeUsername { get; set; } = string.Empty;
    public float Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }

    public ReviewResponse(Review review)
    {
        Id = review.Id;
        TargetType = review.TargetType;
        TargetId = review.TargetId;
        ReviewerId = review.ReviewerId;
        ReviewerUsername = review.Reviewer.Username;
        RevieweeId = review.RevieweeId;
        RevieweeUsername = review.Reviewee.Username;
        Rating = review.Rating;
        Comment = review.Comment;
        CreatedAt = review.CreatedAt;
    }
}
