using System.ComponentModel.DataAnnotations;

namespace SkillSwap.Models;

public enum ListingType
{
    Offered,
    Wanted
}

public class Skill
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    [Range(1.0, 5.0)]
    public float ProficiencyLevel { get; set; } = 0.0f;
    public Category? Category { get; set; } = null;
    public ListingType ListingType { get; set; } = ListingType.Offered;

    [Required]
    public User User { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}