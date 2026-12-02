
using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Data;

namespace SkillSwap.Services;

public class SkillService(DataManager db) : ISkillService
{
   

    public async Task<SkillResponse> CreateSkill(string Name, string Description, float ProficiencyLevel, string CategoryName, ListingType ListingType, int UserId)
    {

        Category category = db.GetCategoryByName(CategoryName) ?? throw new InvalidOperationException($"Category '{CategoryName}' does not exist.");
        User user = db.GetUserById(UserId) ?? throw new InvalidOperationException($"User with ID '{UserId}' does not exist.");


        Skill newSkill = new Skill
        {
            Name = Name,
            Description = Description,
            ProficiencyLevel = ProficiencyLevel,
            ListingType = ListingType,
            User = user,
            Category = category
        };
        db.Skills.Add(newSkill);
        db.SaveChanges();
        return new SkillResponse(newSkill);
    }

    public async Task<bool> DeleteSkill(int id, int userId)
    {
        Skill? skill = db.GetSkillById(id) ?? throw new InvalidOperationException($"Skill with ID '{id}' does not exist.");
        if (skill.User.Id != userId)
            throw new UnauthorizedAccessException("You are not authorized to delete this skill.");
        db.Skills.Remove(skill.Id);
        db.SaveChanges();
        return true;
    }

    

    public async Task<SkillResponse> GetSkillById(int id)
    {
        Skill skill = db.GetSkillById(id) ?? throw new InvalidOperationException($"Skill with ID '{id}' does not exist.");
        return new SkillResponse(skill);
    }

    public async Task<IEnumerable<SkillResponse>> GetSkills(string? query = null, string? category = null, float? minProficiency = null, float? maxProficiency = null, ListingType listingType = ListingType.Offered, string? userEmail = null)
    {
        IEnumerable<Skill> skills = db.Skills.AsEnumerable().Where(s => s.ListingType == listingType);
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

    public async Task<IEnumerable<UserNameResponse>> GetUsersBySkill(List<string> skillNames, MatchMode matchMode, ListingType listingType = ListingType.Offered)
    {
        IEnumerable<Skill> skills = db.Skills.AsEnumerable().Where(s => s.ListingType == listingType);

        

        IEnumerable<User> users;

        if (matchMode == MatchMode.Any)
        {
            users = skills.Where(s => skillNames.Contains(s.Name, StringComparer.OrdinalIgnoreCase))
                          .Select(s => s.User)
                          .Distinct();
        }
        else // MatchMode.All
        {
            users = skills.GroupBy(s => s.User)
                          .Where(g => skillNames.All(skillName => g.Any(s => s.Name.Equals(skillName, StringComparison.OrdinalIgnoreCase))))
                          .Select(g => g.Key);
        }

        return users.Select(u => new UserNameResponse(u));
    }

   

    public async Task<SkillResponse> UpdateSkill(int id, int userId, string? Name = null, string? Description = null, float? ProficiencyLevel = null, string? CategoryName = null, ListingType? ListingType = null)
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
            Category category = db.GetCategoryByName(CategoryName) ?? throw new InvalidOperationException($"Category '{CategoryName}' does not exist.");
            skill.Category = category;
        }
        if (ListingType.HasValue)
            skill.ListingType = ListingType.Value;

        db.Skills.Update(skill);
        db.SaveChanges();
        return new SkillResponse(skill);
    }


}