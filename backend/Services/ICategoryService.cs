using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public interface ICategoryService
{
    public Task<IEnumerable<CategoryResponse>> GetCategories(string? query = null);
    public Task<CategoryResponse> CreateCategory(string Name, string Description);
    public Task<CategoryResponse> UpdateCategory(int id, string? Name = null, string? Description = null);
    public Task<bool> DeleteCategory(int id);
    public Task<CategoryResponse> GetCategoryById(int id);
    public Task<CategoryResponse> GetCategoryByName(string name);
}