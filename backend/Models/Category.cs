using System.ComponentModel.DataAnnotations;
namespace SkillSwap.Models;
public class Category : IEntity
{
    [Key]
    public int Id { get; set; }
    [Required]
    public string Name { get; set; } = string.Empty;
    [Required]
    public string Description { get; set; } = string.Empty;
    public int SkillCount { get; set; } = 0;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Name))
            throw new ValidationException("Name is required.");
        if (string.IsNullOrWhiteSpace(Description))
            throw new ValidationException("Description is required.");
        if (SkillCount < 0)
            throw new ValidationException("SkillCount cannot be negative.");
    }
}