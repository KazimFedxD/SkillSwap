using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace SkillSwap.Models;

public class Skill
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int UserId { get; set; }
    [Required]
    public User User { get; set; } = null!;
}