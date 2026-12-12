using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

using SkillSwap.DTOs;
using SkillSwap.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IAuthService service): ControllerBase
{


    [HttpPost("register")]
    public async Task<ActionResult<GenericResponse<UserResponse>>> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var user = await service.CreateAccountAsync(request.Username, request.Email, request.Password, cancellationToken);
            return Ok(new SuccessResponse<UserResponse>("Account created successfully", user));
        }
        catch (Exception e) when (e is InvalidOperationException or ValidationException or ArgumentException)
        {
            return BadRequest(new ErrorResponse<UserResponse>("Registration failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
    }

    [HttpPost("login")]
    public ActionResult<GenericResponse<TokenResponse>> Login([FromBody] LoginRequest request)
    {
        try
        {
            var user = service.Authenticate(request.Email, request.Password);
            return Ok(new SuccessResponse<TokenResponse>("Login successful", user));
        }
        catch (ArgumentException e)
        {
            return BadRequest(new ErrorResponse<TokenResponse>("Login failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
        catch (InvalidOperationException e)
        {
            return Unauthorized(new ErrorResponse<TokenResponse>("Login failed", new List<Error> { new Error { Type = "InvalidCredentials", Message = e.Message } }, statusCode: 401));
        
        }
    }

    [HttpPost("refresh")]
    public ActionResult<GenericResponse<TokenResponse>> RefreshToken([FromBody] RefreshTokenRequest request)
    {
        try
        {
            var user = service.RefreshToken(request.Email, request.RefreshToken);
            return Ok(new SuccessResponse<TokenResponse>("Token refreshed successfully", user));
        }
        catch (ArgumentException e)
        {
            return BadRequest(new ErrorResponse<TokenResponse>("Token refresh failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
        catch (InvalidOperationException e)
        {
            return Unauthorized(new ErrorResponse<TokenResponse>("Token refresh failed", new List<Error> { new Error { Type = "InvalidRefreshToken", Message = e.Message } }, statusCode: 401));
        }
    }

    [HttpGet("authorized")]
    [Authorize]
    public ActionResult<GenericResponse<string>> Authorized()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var username = User.FindFirst(ClaimTypes.Name)?.Value;
        var email = User.FindFirst(ClaimTypes.Email)?.Value;
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
    
        return Ok(new SuccessResponse<string>("You are authorized", $"User ID: {userId}, Username: {username}, Email: {email}, Role: {role}"));
    }
    [HttpGet("admin")]
    [Authorize(Roles = "Admin")]
    public ActionResult<GenericResponse<string>> Admin()
    {
        return Ok(new SuccessResponse<string>("You are an admin"));
    }
}