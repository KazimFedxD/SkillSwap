using SkillSwap.Models;

namespace SkillSwap.DTOs;

public class CategoryResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int SkillCount { get; set; } = 0;

    public CategoryResponse(Category category)
    {
        Id = category.Id;
        Name = category.Name;
        Description = category.Description;
        SkillCount = category.SkillCount;
    }
}

public class CategoryCreateRequest
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

