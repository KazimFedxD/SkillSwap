using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

using SkillSwap.DTOs;
using SkillSwap.Services;
using SkillSwap.Models;
using System.Security.Claims;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SkillController(ISkillService service): ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetSkills([FromQuery] string? query = null)
    {
        var skills = await service.GetSkills(query);
        if (skills == null || !skills.Any())
            return NotFound(new ErrorResponse<object>("No skills found", new List<Error> { new Error { Type = "NotFound", Message = "No skills match the provided criteria." } }, statusCode: 404));
        
        return Ok(new SuccessResponse<IEnumerable<SkillResponse>>("Skills retrieved successfully", skills));
    }


    [HttpPost]
    public async Task<IActionResult> GetSkillsFiltered([FromQuery] string? query = null, [FromBody] SkillRequest? filters = null)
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

    [HttpPost("create")]
    [Authorize]
    public async Task<IActionResult> CreateSkill([FromBody] SkillCreateRequest request)
    {
        // Extract user ID from claims
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var skill = await service.CreateSkill(request.Name, request.Description, request.ProficiencyLevel, request.CategoryName, request.ListingType, userId);
            return Ok(new SuccessResponse<SkillResponse>("Skill created successfully", skill));
        }
        catch (InvalidOperationException e) {
            return BadRequest(new ErrorResponse<object>("Skill creation failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        } 
    }

    [HttpPost("users-by-skill")]
    public async Task<IActionResult> GetUsersBySkill([FromQuery] List<string> skillNames, [FromQuery] MatchMode matchMode = MatchMode.All, [FromQuery] ListingType listingType = ListingType.Offered)
    {
        if (!skillNames.Any())
            return BadRequest(new ErrorResponse<object>("Skill names are required", new List<Error> { new Error { Type = "InvalidInput", Message = "Skill names are required." } }));
        
        var users = await service.GetUsersBySkill(skillNames, matchMode, listingType);
        if (users == null || !users.Any())
            return NotFound(new ErrorResponse<object>("No users found", new List<Error> { new Error { Type = "NotFound", Message = "No users match the provided skill criteria." } }, statusCode: 404));
        
        return Ok(new SuccessResponse<IEnumerable<UserNameResponse>>("Users retrieved successfully", users));
    }

    [HttpPut("{id}")]
    [Authorize]
    public async Task<IActionResult> UpdateSkill(int id, [FromBody] SkillCreateRequest request)
    {
        try
        {
            int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var skill = await service.UpdateSkill(id, userId, request.Name, request.Description, request.ProficiencyLevel, request.CategoryName, request.ListingType);
            return Ok(new SuccessResponse<SkillResponse>("Skill updated successfully", skill));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("Skill not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
        catch (UnauthorizedAccessException e)
        {
            return StatusCode(403, new ErrorResponse<object>("You are not authorized to update this skill.", new List<Error> { new Error { Type = "Forbidden", Message = e.Message } }, statusCode: 403));
        }
        catch (Exception e)
        {
            return BadRequest(new ErrorResponse<object>("Skill update failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
    }   

    [HttpDelete("{id}")]
    [Authorize]
    public async Task<IActionResult> DeleteSkill(int id)
    {
        try
        {
            int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            bool deleted = await service.DeleteSkill(id, userId);
            if (!deleted)
                return NotFound(new ErrorResponse<object>("Skill not found", new List<Error> { new Error { Type = "NotFound", Message = $"No skill found with ID {id}." } }, statusCode: 404));
            return Ok(new SuccessResponse<object>("Skill deleted successfully", null));
        }
        catch (UnauthorizedAccessException e)
        {
            return StatusCode(403, new ErrorResponse<object>("You are not authorized to delete this skill.", new List<Error> { new Error { Type = "Forbidden", Message = e.Message } }, statusCode: 403));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("Skill not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }
}