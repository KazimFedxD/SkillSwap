using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.ComponentModel.DataAnnotations;

using SkillSwap.DTOs;
using SkillSwap.Services;

namespace SkillSwap.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoryController(ICategoryService service) : ControllerBase
{
    [HttpGet]
    public IActionResult GetCategories([FromQuery] string? query = null)
    {
        var categories = service.GetCategories(query);
        if (categories == null || !categories.Any())
            return NotFound(new ErrorResponse<object>("No categories found", new List<Error> { new Error { Type = "NotFound", Message = "No categories match the provided criteria." } }, statusCode: 404));
        
        return Ok(new SuccessResponse<IEnumerable<CategoryResponse>>("Categories retrieved successfully", categories));
    }



    [HttpPost]
    [Authorize(Roles = "Admin")]
    public IActionResult CreateCategory([FromBody] CategoryCreateRequest request)
    {
        try
        {
            var category = service.CreateCategory(request.Name, request.Description);
            return Ok(new SuccessResponse<CategoryResponse>("Category created successfully", category));
        }
        catch (Exception e) when (e is InvalidOperationException or ValidationException or ArgumentException) {
            return BadRequest(new ErrorResponse<object>("Category creation failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        } 
    }

    [HttpGet("{IdOrName}")]
    public IActionResult GetCategoryById(string IdOrName)
    {
        // IF id is an integer, treat it as an ID; otherwise, treat it as a name
        try {
        CategoryResponse category;
        if (int.TryParse(IdOrName, out int categoryId))
        {
            category = service.GetCategoryById(categoryId);
        }
        else
        {
            category = service.GetCategoryByName(IdOrName);
        }
        if (category == null)
            return NotFound(new ErrorResponse<object>("Category not found", new List<Error> { new Error { Type = "NotFound", Message = $"No category found with ID or name {IdOrName}." } }, statusCode: 404));
        return Ok(new SuccessResponse<CategoryResponse>("Category retrieved successfully", category));
        }
        catch (InvalidOperationException e) {
            return NotFound(new ErrorResponse<object>("Category not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
        }
    
    }  
    

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public IActionResult UpdateCategory(int id, [FromBody] CategoryCreateRequest request)
    {
        try
        {
            CategoryResponse category = service.UpdateCategory(id, request.Name, request.Description);
            return Ok(new SuccessResponse<CategoryResponse>("Category updated successfully", category));
        }
        catch (Exception e) when (e is ValidationException or ArgumentException) {
            return BadRequest(new ErrorResponse<object>("Category update failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
        catch (InvalidOperationException e) {
            if (e.Message.Contains("does not exist"))
                return NotFound(new ErrorResponse<object>("Category not found", new List<Error> { new Error { Type = "NotFound", Message = e.Message } }, statusCode: 404));
            return BadRequest(new ErrorResponse<object>("Category update failed", new List<Error> { new Error { Type = "InvalidInput", Message = e.Message } }));
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public IActionResult DeleteCategory(int id)
    {
        try
        {
            var result = service.DeleteCategory(id);
            if (!result)
                return NotFound(new ErrorResponse<object>("Category deletion failed", new List<Error> { new Error { Type = "NotFound", Message = $"No category found with ID {id}." } }, statusCode: 404));
            return Ok(new SuccessResponse<object>("Category deleted successfully"));
        }
        catch (InvalidOperationException e)
        {
            return BadRequest(new ErrorResponse<object>("Category deletion failed", new List<Error> { new Error { Type = "InvalidOperation", Message = e.Message } }));
        }
    }
}