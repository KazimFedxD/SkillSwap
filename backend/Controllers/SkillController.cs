using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

using SkillSwap.DTOs;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SkillController(ISkillService service): ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetSkills([FromQuery] string? query = null, [FromBody] SkillRequest? filters = null)
    {
        var skills = await service.GetSkills(query, filters?.CategoryName, filters?.MinimumProficiency, filters?.MaximumProficiency, filters?.ListingType, filters?.UserEmail);
        if (skills == null || !skills.Any())
            return NotFound(new ErrorResponse<object>("No skills found", new List<Error> { new Error { Type = "NotFound", Message = "No skills match the provided criteria." } }, statusCode: 404));
        
        return Ok(new SuccessResponse<IEnumerable<SkillResponse>>("Skills retrieved successfully", skills));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetSkillById(int id)
    {
        var skill = await service.GetSkillById(id);
        if (skill == null)
            return NotFound(new ErrorResponse<object>("Skill not found", new List<Error> { new Error { Type = "NotFound", Message = $"No skill found with ID {id}." } }, statusCode: 404));
        return Ok(new SuccessResponse<SkillResponse>("Skill retrieved successfully", skill));
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateSkill([FromBody] SkillCreateRequest request)
    {
        // Extract user ID from claims
        var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == "UserId");
        if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out int userId))
            return Unauthorized(new ErrorResponse<object>("User ID claim is missing or invalid", new List<Error> { new Error { Type = "Unauthorized", Message = "User ID claim is missing or invalid." } }, statusCode: 401));
        

        try
        {
            var skill = await service.CreateSkill(request.Name, request.Description, request.ProficiencyLevel, request.CategoryName, request.ListingType, userId);
            return Ok(new SuccessResponse<SkillResponse>("Skill created successfully", skill));
        }
        catch (InvalidOperationException e) {
            return BadRequest(new ErrorResponse<object>("Skill creation failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        } 
    }

}