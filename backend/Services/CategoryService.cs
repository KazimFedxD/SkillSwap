using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class CategoryService(DataManager db) : ICategoryService
{
     public Task<CategoryResponse> CreateCategory(string Name, string Description)
    {
        Category newCategory = new Category
        {
            Name = Name,
            Description = Description
        };
        db.Categories.Add(newCategory);
        db.SaveChanges();
        return Task.FromResult(new CategoryResponse(newCategory));
    }

    public async Task<bool> DeleteCategory(int id)
    {
        Category? category = db.GetCategoryById(id);
        if (category == null)
            return false;

        Skill[] skillsInCategory = db.Skills.Where(s => s.Category != null && s.Category.Id == id).ToArray();
        foreach (Skill skill in skillsInCategory)
            db.Skills.Remove(skill.Id);

        db.Categories.Remove(id);
        db.SaveChanges();
        return true;
    }

    public async Task<IEnumerable<CategoryResponse>> GetCategories(string? query = null)
    {
        IEnumerable<Category> categories = db.Categories.AsEnumerable();
        if (!string.IsNullOrWhiteSpace(query))
            categories = categories.Where(c => c.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || c.Description.Contains(query, StringComparison.OrdinalIgnoreCase));
        return categories.Select(c => new CategoryResponse(c));
    }

    public async Task<CategoryResponse> UpdateCategory(int id, string? Name = null, string? Description = null)
    {
        Category? category = db.GetCategoryById(id) ?? throw new InvalidOperationException($"Category with ID '{id}' does not exist.");

        if (!string.IsNullOrWhiteSpace(Name))
            category.Name = Name;
        if (!string.IsNullOrWhiteSpace(Description))
            category.Description = Description;

        db.Categories.Update(category);
        db.SaveChanges();
        return new CategoryResponse(category);
    }

    public async Task<CategoryResponse> GetCategoryById(int id)
    {
        Category? category = db.GetCategoryById(id) ?? throw new InvalidOperationException($"Category with ID '{id}' does not exist.");
        return new CategoryResponse(category);
    }

    public async Task<CategoryResponse> GetCategoryByName(string name)
    {
        Category? category = db.GetCategoryByName(name) ?? throw new InvalidOperationException($"Category with name '{name}' does not exist.");
        return new CategoryResponse(category);
    }
}