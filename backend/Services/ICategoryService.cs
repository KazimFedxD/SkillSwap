using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface ICategoryService
{
    public IEnumerable<CategoryResponse> GetCategories(string? query = null);
    public CategoryResponse CreateCategory(string Name, string Description);
    public CategoryResponse UpdateCategory(int id, string? Name = null, string? Description = null);
    public bool DeleteCategory(int id);
    public CategoryResponse GetCategoryById(int id);
    public CategoryResponse GetCategoryByName(string name);
}