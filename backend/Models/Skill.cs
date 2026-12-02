using System.ComponentModel.DataAnnotations;

namespace SkillSwap.Models;

public enum ListingType
{
    Offered,
    Wanted
}

public class Skill : IEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    [Range(1.0, 5.0)]
    public float ProficiencyLevel { get; set; } = 0.0f;
    public Category Category { get; set; } = null!;
    public ListingType ListingType { get; set; } = ListingType.Offered;

    [Required]
    public User User { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Name))
            throw new ValidationException("Name is required.");
        if (ProficiencyLevel < 1.0f || ProficiencyLevel > 5.0f)
            throw new ValidationException("ProficiencyLevel must be between 1.0 and 5.0.");
        if (User == null)
            throw new ValidationException("User is required.");
    }


}