using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class SkillResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; }
    public float ProficiencyLevel { get; set; }
    public ListingType ListingType { get; set; }
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string User { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;


    public SkillResponse(Skill skill)
    {
        Id = skill.Id;
        Name = skill.Name;
        Description = skill.Description;
        ProficiencyLevel = skill.ProficiencyLevel;
        ListingType = skill.ListingType;
        Category = skill.Category.Name;
        UserId = skill.User.Id;
        Username = skill.User.Username;
        User = skill.User.Email;
        CreatedAt = skill.CreatedAt;
    }
}

public class SkillCreateRequest
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public float ProficiencyLevel { get; set; } = 0.0f;
    public string CategoryName { get; set; } = string.Empty;
    public ListingType ListingType { get; set; } = ListingType.Offered;
}

public class SkillRequest
{
    public string CategoryName { get; set; } = string.Empty;
    public float MinimumProficiency { get; set; } = 0.0f;
    public float MaximumProficiency { get; set; } = 5.0f;
    public ListingType ListingType { get; set; } = ListingType.Offered;
    public string UserEmail { get; set; } = string.Empty;
}

