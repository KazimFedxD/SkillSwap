using SkillSwap.Data;
using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public class ReviewService(DataManager db) : IReviewService
{
    public ReviewResponse CreateReview(int reviewerId, ReviewTargetType targetType, int targetId, float rating, string comment)
    {
        User reviewer = db.GetUserById(reviewerId)
            ?? throw new InvalidOperationException($"User with ID '{reviewerId}' does not exist.");

        User reviewee;
        if (targetType == ReviewTargetType.Exchange)
        {
            Exchange exchange = db.GetExchangeById(targetId)
                ?? throw new InvalidOperationException($"No exchange found with ID {targetId}.");
            if (!exchange.IsCompleted)
                throw new InvalidOperationException("Only completed exchanges can be reviewed.");
            if (!exchange.IsUserInvolved(reviewerId))
                throw new UnauthorizedAccessException("You can only review exchanges you participated in.");

            reviewee = exchange.IsUserOfferor(reviewerId) ? exchange.Offeree : exchange.Offeror;
        }
        else if (targetType == ReviewTargetType.Favour)
        {
            Favour favour = db.GetFavourById(targetId)
                ?? throw new InvalidOperationException($"No favour found with ID {targetId}.");
            if (!favour.IsCompleted)
                throw new InvalidOperationException("Only completed favours can be reviewed.");
            if (!favour.IsUserInvolved(reviewerId))
                throw new UnauthorizedAccessException("You can only review favours you participated in.");

            reviewee = favour.IsUserRequester(reviewerId) ? favour.Provider : favour.Requester;
        }
        else
        {
            throw new ArgumentException($"Unsupported review target type '{targetType}'.", nameof(targetType));
        }

        if (db.Reviews.Any(r => r.ReviewerId == reviewerId && r.TargetType == targetType && r.TargetId == targetId))
            throw new InvalidOperationException("You have already reviewed this completed task.");

        Review review = new Review
        {
            TargetType = targetType,
            TargetId = targetId,
            ReviewerId = reviewer.Id,
            Reviewer = reviewer,
            RevieweeId = reviewee.Id,
            Reviewee = reviewee,
            Rating = rating,
            Comment = (comment ?? string.Empty).Trim(),
            CreatedAt = DateTime.UtcNow
        };

        db.Reviews.Add(review);

        var revieweeReviews = db.Reviews.Where(r => r.RevieweeId == reviewee.Id).ToList();
        reviewee.RatingCount = revieweeReviews.Count;
        reviewee.Rating = revieweeReviews.Count > 0
            ? (float)Math.Round(revieweeReviews.Average(r => r.Rating), 2, MidpointRounding.AwayFromZero)
            : 0.0f;
        reviewee.UpdatedAt = DateTime.UtcNow;

        db.Users.Update(reviewee);
        db.SaveChanges();
        return new ReviewResponse(review);
    }

    public IEnumerable<ReviewResponse> GetReviewsForUser(int userId)
    {
        if (db.GetUserById(userId) == null)
            throw new InvalidOperationException($"User with ID '{userId}' does not exist.");

        return db.Reviews
            .Where(r => r.RevieweeId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewResponse(r))
            .ToList();
    }

    public IEnumerable<ReviewResponse> GetReviewsForTarget(ReviewTargetType targetType, int targetId)
    {
        if (targetType == ReviewTargetType.Exchange)
        {
            Exchange exchange = db.GetExchangeById(targetId)
                ?? throw new InvalidOperationException($"No exchange found with ID {targetId}.");
            if (!exchange.IsCompleted)
                throw new InvalidOperationException("Reviews are only available for completed exchanges.");
        }
        else if (targetType == ReviewTargetType.Favour)
        {
            Favour favour = db.GetFavourById(targetId)
                ?? throw new InvalidOperationException($"No favour found with ID {targetId}.");
            if (!favour.IsCompleted)
                throw new InvalidOperationException("Reviews are only available for completed favours.");
        }
        else
        {
            throw new ArgumentException($"Unsupported review target type '{targetType}'.", nameof(targetType));
        }

        return db.Reviews
            .Where(r => r.TargetType == targetType && r.TargetId == targetId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewResponse(r))
            .ToList();
    }
}
