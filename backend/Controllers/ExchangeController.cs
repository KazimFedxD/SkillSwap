using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using SkillSwap.DTOs;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ExchangeController(IExchangeService service) : ControllerBase
{
    [HttpGet]
    [Authorize]
    public IActionResult GetYourExchanges()
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var exchanges = service.GetUserExchanges(userId);
        return Ok(new SuccessResponse<IEnumerable<ExchangeResponse>>("Exchanges retrieved successfully", exchanges));
    }

    [HttpGet("{exchangeId}")]
    [Authorize]
    public IActionResult GetExchangeById(int exchangeId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = service.GetExchangeById(exchangeId, userId);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange retrieved successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user." } }, statusCode: 404));
        }
        catch (InvalidOperationException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user." } }, statusCode: 404));
        }
    }

    [HttpPost("create")]
    [Authorize]
    public async Task<IActionResult> CreateExchange([FromBody] CreateExchangeRequest request, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        if (userId != request.OfferorId)
            return StatusCode(403, new ErrorResponse<object>("You are not authorized to create an exchange for another user.", new List<Error> { new Error { Type = "Unauthorized", Message = "You can only create exchanges for yourself." } }, statusCode: 403));

        try
        {
            var exchange = await service.CreateExchangeAsync(request.Title, request.OfferorId, request.OffereeId, request.OfferedItems, request.RequestedItems, request.OfferorDescription, request.OffereeDescription, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange created successfully", exchange));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be created.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/counter")]
    [Authorize]
    public async Task<IActionResult> CounterExchange(int exchangeId, [FromBody] CounterExchangeRequest request, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.CounterExchangeAsync(exchangeId, userId, request.Title, request.OfferedItems, request.RequestedItems, request.OfferorDescription, request.OffereeDescription, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange countered successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to counter it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be countered.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/accept")]
    [Authorize]
    public async Task<IActionResult> AcceptExchange(int exchangeId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.AcceptExchangeAsync(exchangeId, userId, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange accepted successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to accept it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be accepted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/reject")]
    [Authorize]
    public async Task<IActionResult> RejectExchange(int exchangeId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.RejectExchangeAsync(exchangeId, userId, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange rejected successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to reject it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be rejected.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/complete")]
    [Authorize]
    public async Task<IActionResult> CompleteExchange(int exchangeId, [FromForm] CompleteExchangeRequest request, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.CompleteExchangeAsync(exchangeId, userId, request.Files, request.Links, request.Note, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange proof submitted successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to complete it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange proof could not be submitted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/cancel")]
    [Authorize]
    public async Task<IActionResult> CancelExchange(int exchangeId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.CancelExchangeAsync(exchangeId, userId, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange canceled successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to cancel it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be canceled.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/items/{exchangeItemId}/complete")]
    [Authorize]
    public IActionResult CompleteExchangeItem(int exchangeId, int exchangeItemId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = service.CompleteExchangeItem(exchangeId, exchangeItemId, userId);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange item completed successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to complete its items." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange item could not be completed.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/items/{exchangeItemId}/uncomplete")]
    [Authorize]
    public IActionResult UncompleteExchangeItem(int exchangeId, int exchangeItemId)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = service.UncompleteExchangeItem(exchangeId, exchangeItemId, userId);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange item marked as incomplete", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to update its items." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange item could not be uncompleted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/verify")]
    [Authorize]
    public async Task<IActionResult> VerifyExchangeCompletion(int exchangeId, CancellationToken cancellationToken)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.VerifyExchangeCompletionAsync(exchangeId, userId, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange verified successfully", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to verify it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be verified.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }

    [HttpPost("{exchangeId}/refute")]
    [Authorize]
    public async Task<IActionResult> RefuteExchangeCompletion(int exchangeId, [FromBody] RefuteRequest? request = null, CancellationToken cancellationToken = default)
    {
        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        try
        {
            var exchange = await service.RefuteExchangeCompletionAsync(exchangeId, userId, request?.Reason, cancellationToken);
            return Ok(new SuccessResponse<ExchangeResponse>("Exchange completion refuted", exchange));
        }
        catch (UnauthorizedAccessException)
        {
            return NotFound(new ErrorResponse<object>("Exchange not found.", new List<Error> { new Error { Type = "NotFound", Message = $"No exchange found with ID {exchangeId} for the current user, or you are not authorized to refute it." } }, statusCode: 404));
        }
        catch (Exception e) when (e is InvalidOperationException or ArgumentException or ValidationException)
        {
            return BadRequest(new ErrorResponse<object>("Exchange could not be refuted.", new List<Error> { new Error { Type = "BadRequest", Message = e.Message } }, statusCode: 400));
        }
    }
}
