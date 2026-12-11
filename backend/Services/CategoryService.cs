using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class CategoryService(DataManager db) : ICategoryService
{
     public CategoryResponse CreateCategory(string Name, string Description)
    {
        string trimmedName = Name?.Trim() ?? string.Empty;
        string trimmedDescription = Description?.Trim() ?? string.Empty;

        if (!string.IsNullOrWhiteSpace(trimmedName) && db.GetCategoryByName(trimmedName) != null)
            throw new InvalidOperationException($"Category '{trimmedName}' already exists.");

        Category newCategory = new Category
        {
            Name = trimmedName,
            Description = trimmedDescription
        };
        db.Categories.Add(newCategory);
        db.SaveChanges();
        return new CategoryResponse(newCategory);
    }

    public bool DeleteCategory(int id)
    {
        Category? category = db.GetCategoryById(id);
        if (category == null)
            return false;

        Skill[] skillsInCategory = db.Skills.Where(s => s.CategoryId == id).ToArray();
        int[] skillIds = skillsInCategory.Select(s => s.Id).ToArray();
        if (skillIds.Length > 0 && db.Exchanges.Any(e => skillIds.Any(sid => e.IsSkillInvolved(sid))))
            throw new InvalidOperationException("Cannot delete category because one or more of its skills are referenced by existing exchanges.");
        if (skillIds.Length > 0 && db.Favours.Any(f => skillIds.Any(sid => f.IsSkillInvolved(sid))))
            throw new InvalidOperationException("Cannot delete category because one or more of its skills are referenced by existing favours.");

        foreach (Skill skill in skillsInCategory)
            db.Skills.Remove(skill.Id);

        db.Categories.Remove(id);
        db.SaveChanges();
        return true;
    }

    public IEnumerable<CategoryResponse> GetCategories(string? query = null)
    {
        IEnumerable<Category> categories = db.Categories.AsEnumerable();
        if (!string.IsNullOrWhiteSpace(query))
            categories = categories.Where(c => c.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || c.Description.Contains(query, StringComparison.OrdinalIgnoreCase));
        return categories.Select(c => new CategoryResponse(c));
    }

    public CategoryResponse UpdateCategory(int id, string? Name = null, string? Description = null)
    {
        Category? category = db.GetCategoryById(id) ?? throw new InvalidOperationException($"Category with ID '{id}' does not exist.");

        if (!string.IsNullOrWhiteSpace(Name))
        {
            string trimmedName = Name.Trim();
            Category? duplicate = db.GetCategoryByName(trimmedName);
            if (duplicate != null && duplicate.Id != id)
                throw new InvalidOperationException($"Category '{trimmedName}' already exists.");
            category.Name = trimmedName;
        }
        if (!string.IsNullOrWhiteSpace(Description))
            category.Description = Description.Trim();

        db.Categories.Update(category);
        db.SaveChanges();
        return new CategoryResponse(category);
    }

    public CategoryResponse GetCategoryById(int id)
    {
        Category? category = db.GetCategoryById(id) ?? throw new InvalidOperationException($"Category with ID '{id}' does not exist.");
        return new CategoryResponse(category);
    }

    public CategoryResponse GetCategoryByName(string name)
    {
        Category? category = db.GetCategoryByName(name) ?? throw new InvalidOperationException($"Category with name '{name}' does not exist.");
        return new CategoryResponse(category);
    }
}