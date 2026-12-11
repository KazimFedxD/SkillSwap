using System.ComponentModel.DataAnnotations;

namespace SkillSwap.Models;


public class User : IEntity
{
    public int Id { get; set; }
    [Required]
    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    [Required]
    public string PasswordHash { get; set; } = string.Empty;
    [MaxLength(500)]
    public string Bio { get; set; } = string.Empty;

    public int ReputationScore { get; set; } = 0;
    public int FavourPoints { get; set; } = 0;
    [Range(0.0, 5.0)]
    public float Rating { get; set; } = 0.0f;
    public int RatingCount { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    public bool IsAdmin { get; set; } = false;

    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiryTime { get; set; }

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Username))
            throw new ValidationException("Username is required.");
        if (Username.Length > 50)
            throw new ValidationException("Username cannot exceed 50 characters.");
        if (string.IsNullOrWhiteSpace(Email))
            throw new ValidationException("Email is required.");
        if (string.IsNullOrWhiteSpace(PasswordHash))
            throw new ValidationException("PasswordHash is required.");
        if (Bio != null && Bio.Length > 500)
            throw new ValidationException("Bio cannot exceed 500 characters.");
        if (ReputationScore < 0)
            throw new ValidationException("ReputationScore cannot be negative.");
        if (FavourPoints < 0)
            throw new ValidationException("FavourPoints cannot be negative.");
        if (Rating < 0.0f || Rating > 5.0f)
            throw new ValidationException("Rating must be between 0.0 and 5.0.");
        if (RatingCount < 0)
            throw new ValidationException("RatingCount cannot be negative.");
    }

}