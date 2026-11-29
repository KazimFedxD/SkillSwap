using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace SkillSwap.Models;


[Index(nameof(Email), IsUnique = true)]
public class User
{
    [Key]
    public int Id { get; set; }
    [Required]
    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    [Required]
    public string PasswordHash { get; set; } = string.Empty;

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

}