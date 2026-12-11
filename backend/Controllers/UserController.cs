using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using SkillSwap.DTOs;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController(IUserService service) : ControllerBase
{
    [HttpGet("me")]
    [Authorize]
    public IActionResult GetMyProfile()
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var profile = service.GetMyProfile(userId);
            return Ok(new SuccessResponse<MyProfileResponse>("Profile retrieved successfully", profile));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("User not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }

    [HttpPut("me")]
    [Authorize]
    public IActionResult UpdateMyProfile([FromBody] UpdateProfileRequest request)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var profile = service.UpdateMyProfile(userId, request.Username, request.Bio);
            return Ok(new SuccessResponse<MyProfileResponse>("Profile updated successfully", profile));
        }
        catch (Exception e) when (e is ValidationException or ArgumentException)
        {
            return BadRequest(new ErrorResponse<object>("Profile update failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }, statusCode: 400));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("User not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }

    [HttpGet("{userId:int}")]
    public IActionResult GetPublicProfile(int userId)
    {
        try
        {
            var profile = service.GetPublicProfile(userId);
            return Ok(new SuccessResponse<PublicUserProfileResponse>("Public profile retrieved successfully", profile));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("User not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }

    [HttpGet("{userId:int}/portfolio")]
    public IActionResult GetUserPortfolio(int userId)
    {
        try
        {
            var portfolio = service.GetUserPortfolio(userId);
            return Ok(new SuccessResponse<IEnumerable<PortfolioItemResponse>>("Portfolio retrieved successfully", portfolio));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("User not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }

    [HttpGet("leaderboard")]
    public IActionResult GetLeaderboard([FromQuery] string? category = null, [FromQuery] int limit = 20)
    {
        var leaderboard = service.GetLeaderboard(category, limit);
        return Ok(new SuccessResponse<IEnumerable<LeaderboardEntryResponse>>("Leaderboard retrieved successfully", leaderboard));
    }
}
