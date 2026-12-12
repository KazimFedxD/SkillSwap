using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using SkillSwap.DTOs;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FavourController(IFavourService service) : ControllerBase
{
    [HttpGet]
    [Authorize]
    public IActionResult GetYourFavours()
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var favours = service.GetUserFavours(userId);
        return Ok(new SuccessResponse<IEnumerable<FavourResponse>>("Favours retrieved successfully", favours));
    }

    [HttpGet("{favourId}")]
    [Authorize]
    public IActionResult GetFavourById(int favourId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = service.GetFavourById(favourId, userId);
            return Ok(new SuccessResponse<FavourResponse>("Favour retrieved successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user." } }, statusCode: 404));
        }
        catch (InvalidOperationException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user." } }, statusCode: 404));
        }
    }

    [HttpPost("create")]
    [Authorize]
    public async Task<IActionResult> CreateFavourDraft([FromBody] CreateFavourDraftRequest request, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.CreateFavourDraftAsync(userId, request.ProviderId, request.Title, request.Description, request.RequestedItems, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour draft created successfully", favour));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour draft could not be created.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPut("{favourId}/draft")]
    [Authorize]
    public IActionResult UpdateFavourDraft(int favourId, [FromBody] UpdateFavourDraftRequest request)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = service.UpdateFavourDraft(favourId, userId, request.ExtraBonusPoints, request.Title, request.Description);
            return Ok(new SuccessResponse<FavourResponse>("Favour draft updated successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to update it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour draft could not be updated.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/submit")]
    [Authorize]
    public async Task<IActionResult> SubmitFavour(int favourId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.SubmitFavourAsync(favourId, userId, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour submitted and points escrowed successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to submit it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be submitted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/cancel")]
    [Authorize]
    public async Task<IActionResult> CancelFavour(int favourId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.CancelFavourAsync(favourId, userId, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour canceled successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to cancel it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be canceled.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/accept")]
    [Authorize]
    public async Task<IActionResult> AcceptFavour(int favourId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.AcceptFavourAsync(favourId, userId, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour accepted successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to accept it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be accepted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/reject")]
    [Authorize]
    public async Task<IActionResult> RejectFavour(int favourId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.RejectFavourAsync(favourId, userId, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour rejected and points refunded", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to reject it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be rejected.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/items/{itemId}/complete")]
    [Authorize]
    public IActionResult CompleteFavourItem(int favourId, int itemId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = service.CompleteFavourItem(favourId, itemId, userId);
            return Ok(new SuccessResponse<FavourResponse>("Favour item completed successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to complete its items." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour item could not be completed.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/items/{itemId}/uncomplete")]
    [Authorize]
    public IActionResult UncompleteFavourItem(int favourId, int itemId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = service.UncompleteFavourItem(favourId, itemId, userId);
            return Ok(new SuccessResponse<FavourResponse>("Favour item marked as incomplete", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to update its items." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour item could not be uncompleted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/complete")]
    [Authorize]
    public async Task<IActionResult> CompleteFavour(int favourId, [FromForm] CompleteFavourRequest request, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.CompleteFavourAsync(favourId, userId, request.Files, request.Links, request.Note, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour proof submitted successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to complete it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour proof could not be submitted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/verify")]
    [Authorize]
    public async Task<IActionResult> VerifyFavourCompletion(int favourId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.VerifyFavourCompletionAsync(favourId, userId, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour verified and completed successfully", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to verify it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be verified.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{favourId}/refute")]
    [Authorize]
    public async Task<IActionResult> RefuteFavourCompletion(int favourId, [FromBody] RefuteRequest? request = null, CancellationToken cancellationToken = default)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var favour = await service.RefuteFavourCompletionAsync(favourId, userId, request?.Reason, cancellationToken);
            return Ok(new SuccessResponse<FavourResponse>("Favour completion refuted", favour));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Favour not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No favour found with ID {favourId} for the current user, or you are not authorized to refute it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Favour could not be refuted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }
}
