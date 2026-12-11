
using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class SkillService(DataManager db) : ISkillService
{
   

    public SkillResponse CreateSkill(string Name, string Description, float ProficiencyLevel, string CategoryName, ListingType ListingType, int UserId)
    {

        Category category = db.GetCategoryByName(CategoryName) ?? throw new InvalidOperationException($"Category '{CategoryName}' does not exist.");
        User user = db.GetUserById(UserId) ?? throw new InvalidOperationException($"User with ID '{UserId}' does not exist.");


        Skill newSkill = new Skill(Name, Description, ProficiencyLevel, ListingType, category, user);
        db.Skills.Add(newSkill);
        category.SkillCount++;
        db.Categories.Update(category);
        db.SaveChanges();
        return new SkillResponse(newSkill);
    }

    public bool DeleteSkill(int id, int userId)
    {
        Skill? skill = db.GetSkillById(id) ?? throw new InvalidOperationException($"Skill with ID '{id}' does not exist.");
        if (skill.UserId != userId)
            throw new UnauthorizedAccessException("You are not authorized to delete this skill.");
        if (db.Exchanges.Any(e => e.IsSkillInvolved(id)))
            throw new InvalidOperationException("Cannot delete skill because it is referenced by an existing exchange.");
        if (db.Favours.Any(f => f.IsSkillInvolved(id)))
            throw new InvalidOperationException("Cannot delete skill because it is referenced by an existing favour.");

        db.Skills.Remove(skill.Id);
        Category? category = db.GetCategoryById(skill.CategoryId);
        if (category != null && category.SkillCount > 0)
        {
            category.SkillCount--;
            db.Categories.Update(category);
        }
        db.SaveChanges();
        return true;
    }

    

    public SkillResponse GetSkillById(int id)
    {
        Skill skill = db.GetSkillById(id) ?? throw new InvalidOperationException($"Skill with ID '{id}' does not exist.");
        return new SkillResponse(skill);
    }

    public IEnumerable<SkillResponse> GetSkills(string? query = null, string? category = null, float? minProficiency = null, float? maxProficiency = null, ListingType? listingType = ListingType.Offered, string? userEmail = null)
    {
        IEnumerable<Skill> skills = db.Skills.AsEnumerable();
        if (listingType.HasValue)
            skills = skills.Where(s => s.ListingType == listingType.Value);
        if (!string.IsNullOrWhiteSpace(category))
            skills = skills.Where(s => s.Category != null && s.Category.Name.Equals(category, StringComparison.OrdinalIgnoreCase));
        if (!string.IsNullOrWhiteSpace(userEmail))
            skills = skills.Where(s => s.User.Email.Equals(userEmail, StringComparison.OrdinalIgnoreCase));
        if (minProficiency.HasValue)
            skills = skills.Where(s => s.ProficiencyLevel >= minProficiency.Value);
        if (maxProficiency.HasValue)
            skills = skills.Where(s => s.ProficiencyLevel <= maxProficiency.Value); 
        if (!string.IsNullOrWhiteSpace(query))
            skills = skills.Where(s => s.Name.Contains(query, StringComparison.OrdinalIgnoreCase) || s.Description.Contains(query, StringComparison.OrdinalIgnoreCase));
        return skills.Select(s => new SkillResponse(s));
    }

    public IEnumerable<UserNameResponse> GetUsersBySkill(List<string> skillNames, MatchMode matchMode, ListingType listingType = ListingType.Offered)
    {
        IEnumerable<Skill> skills = db.Skills.AsEnumerable().Where(s => s.ListingType == listingType);

        

        IEnumerable<User> users;

        if (matchMode == MatchMode.Any)
        {
            users = skills.Where(s => skillNames.Contains(s.Name, StringComparer.OrdinalIgnoreCase))
                          .GroupBy(s => s.UserId)
                          .Select(g => g.First().User);
        }
        else // MatchMode.All
        {
            users = skills.GroupBy(s => s.UserId)
                          .Where(g => skillNames.All(skillName => g.Any(s => s.Name.Equals(skillName, StringComparison.OrdinalIgnoreCase))))
                          .Select(g => g.First().User);
        }

        return users.Select(u => new UserNameResponse(u));
    }

   

    public SkillResponse UpdateSkill(int id, int userId, string? Name = null, string? Description = null, float? ProficiencyLevel = null, string? CategoryName = null, ListingType? ListingType = null)
    {
        Skill? skill = db.GetSkillById(id) ?? throw new InvalidOperationException($"Skill with ID '{id}' does not exist.");
        if (skill.User.Id != userId)
            throw new UnauthorizedAccessException("You are not authorized to update this skill.");

        if (!string.IsNullOrWhiteSpace(Name))
            skill.Name = Name;
        if (!string.IsNullOrWhiteSpace(Description))
            skill.Description = Description;
        if (ProficiencyLevel.HasValue)
            skill.ProficiencyLevel = ProficiencyLevel.Value;
        if (!string.IsNullOrWhiteSpace(CategoryName))
        {
            Category newCategory = db.GetCategoryByName(CategoryName) ?? throw new InvalidOperationException($"Category '{CategoryName}' does not exist.");
            if (skill.CategoryId != newCategory.Id)
            {
                Category? oldCategory = db.GetCategoryById(skill.CategoryId);
                if (oldCategory != null && oldCategory.SkillCount > 0)
                {
                    oldCategory.SkillCount--;
                    db.Categories.Update(oldCategory);
                }
                newCategory.SkillCount++;
                db.Categories.Update(newCategory);
                skill.Category = newCategory;
                skill.CategoryId = newCategory.Id;
            }
        }
        if (ListingType.HasValue)
            skill.ListingType = ListingType.Value;

        skill.UpdatedAt = DateTime.UtcNow;
        db.Skills.Update(skill);
        db.SaveChanges();
        return new SkillResponse(skill);
    }


}