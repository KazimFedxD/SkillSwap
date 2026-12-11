using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace SkillSwap.Models;

public enum ReviewTargetType
{
    Exchange,
    Favour
}

public class Review : IEntity
{
    public int Id { get; set; }
    public ReviewTargetType TargetType { get; set; }
    public int TargetId { get; set; }

    public int ReviewerId { get; set; }
    [JsonIgnore]
    public User Reviewer { get; set; } = null!;

    public int RevieweeId { get; set; }
    [JsonIgnore]
    public User Reviewee { get; set; } = null!;

    public float Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public void Validate()
    {
        if (TargetId <= 0)
            throw new ValidationException("TargetId must be a positive integer.");
        if (ReviewerId <= 0)
            throw new ValidationException("ReviewerId must be a positive integer.");
        if (RevieweeId <= 0)
            throw new ValidationException("RevieweeId must be a positive integer.");
        if (ReviewerId == RevieweeId)
            throw new ValidationException("Reviewer and Reviewee cannot be the same user.");
        if (Rating < 1.0f || Rating > 5.0f)
            throw new ValidationException("Rating must be between 1.0 and 5.0.");
        if (Comment != null && Comment.Length > 1000)
            throw new ValidationException("Comment cannot exceed 1000 characters.");
    }
}
