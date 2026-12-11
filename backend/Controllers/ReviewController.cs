using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using SkillSwap.DTOs;
using SkillSwap.Models;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewController(IReviewService service) : ControllerBase
{
    [HttpPost]
    [Authorize]
    public IActionResult CreateReview([FromBody] CreateReviewRequest request)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var review = service.CreateReview(userId, request.TargetType, request.TargetId, request.Rating, request.Comment);
            return Ok(new SuccessResponse<ReviewResponse>("Review submitted successfully", review));
        }
        catch (UnauthorizedAccessException e)
        {
            return StatusCode(403, new ErrorResponse<object>("You are not authorized to review this task.", new List<Error> { new Error { Type = "Forbidden", Message = e.Message } }, statusCode: 403));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Review could not be submitted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpGet("user/{userId:int}")]
    public IActionResult GetReviewsForUser(int userId)
    {
        try
        {
            var reviews = service.GetReviewsForUser(userId);
            return Ok(new SuccessResponse<IEnumerable<ReviewResponse>>("Reviews retrieved successfully", reviews));
        }
        catch (InvalidOperationException e)
        {
            return NotFound(new ErrorResponse<object>("User not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    }

    [HttpGet("exchange/{exchangeId:int}")]
    public IActionResult GetReviewsForExchange(int exchangeId)
    {
        try
        {
            var reviews = service.GetReviewsForTarget(ReviewTargetType.Exchange, exchangeId);
            return Ok(new SuccessResponse<IEnumerable<ReviewResponse>>("Exchange reviews retrieved successfully", reviews));
        }
        catch (InvalidOperationException e)
        {
            if (e.Message.StartsWith("No exchange found"))
                return NotFound(new ErrorResponse<object>("Exchange not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
            return BadRequest(new ErrorResponse<object>("Reviews unavailable", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpGet("favour/{favourId:int}")]
    public IActionResult GetReviewsForFavour(int favourId)
    {
        try
        {
            var reviews = service.GetReviewsForTarget(ReviewTargetType.Favour, favourId);
            return Ok(new SuccessResponse<IEnumerable<ReviewResponse>>("Favour reviews retrieved successfully", reviews));
        }
        catch (InvalidOperationException e)
        {
            if (e.Message.StartsWith("No favour found"))
                return NotFound(new ErrorResponse<object>("Favour not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
            return BadRequest(new ErrorResponse<object>("Reviews unavailable", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }
}
