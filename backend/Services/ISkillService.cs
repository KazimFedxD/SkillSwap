
using SkillSwap.DTOs;
using SkillSwap.Models;

namespace SkillSwap.Services;

public enum MatchMode
{
    Any,
    All
}

public interface ISkillService
{
    public Task<IEnumerable<SkillResponse>> GetSkills(string? query = null, 
                                                string? category = null,
                                                float? minProficiency = null,
                                                float? maxProficiency = null,
                                                ListingType? listingType = ListingType.Offered,
                                                string? userEmail = null
    );

    public Task<SkillResponse> GetSkillById(int id);

    public Task<SkillResponse> CreateSkill(string Name, string Description, float ProficiencyLevel, string CategoryName, ListingType ListingType, int UserId);

    public Task<SkillResponse> UpdateSkill(int id, int userId, string? Name = null, string? Description = null, float? ProficiencyLevel = null, string? CategoryName = null, ListingType? ListingType = null);

    public Task<bool> DeleteSkill(int id, int userId);

    public Task<IEnumerable<UserNameResponse>> GetUsersBySkill(List<string> skillNames, MatchMode matchMode = MatchMode.All, ListingType listingType = ListingType.Offered);


}