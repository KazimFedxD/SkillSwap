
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

    public Task<IEnumerable<UserResponse>> GetUsersBySkill(List<string> skillNames, MatchMode matchMode, ListingType? listingType = null);

}