using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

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
    public ListingType ListingType { get; set; } = ListingType.Offered;

    public int CategoryId { get; set; }
    public int UserId { get; set; }

    [JsonIgnore]
    public Category Category { get; set; } = null!;
    [JsonIgnore]
    public User User { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Name))
            throw new ValidationException("Name is required.");
        if (ProficiencyLevel < 1.0f || ProficiencyLevel > 5.0f)
            throw new ValidationException("ProficiencyLevel must be between 1.0 and 5.0.");
        if (UserId <= 0)
            throw new ValidationException("UserId must be a positive integer.");
        if (CategoryId <= 0)
            throw new ValidationException("CategoryId must be a positive integer.");
    }

    public Skill(string name, string description, float proficiencyLevel, ListingType listingType, Category category, User user)
    {
        Name = name;
        Description = description;
        ProficiencyLevel = proficiencyLevel;
        ListingType = listingType;
        Category = category;
        User = user;
        CategoryId = category.Id;
        UserId = user.Id;
    }

    public Skill(string name, string description, float proficiencyLevel, ListingType listingType, int categoryId, int userId)
    {
        Name = name;
        Description = description;
        ProficiencyLevel = proficiencyLevel;
        ListingType = listingType;
        CategoryId = categoryId;
        UserId = userId;
    }

    [JsonConstructor]
    public Skill() {}


}