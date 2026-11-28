using SkillSwap.Models;
using System.Collections.Generic;

namespace SkillSwap.DTOs;

public class Error
{
    public string Type { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

public class GenericResponse<T>
{
    public bool Success { get; set; }
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
    public List<Error> Errors { get; set; } = new List<Error>();

    public GenericResponse(bool success, int statusCode, string message, T? data = default, List<Error>? errors = null)
    {
        Success = success;
        StatusCode = success ? 200 : 400;
        Message = message;
        Data = data;
        Errors = errors ?? new List<Error>();
        if (!success && errors == null)
        {
            Errors.Add(new Error { Type = "Unknown", Message = "An unknown error occurred." });
        }
    }
}

public class SuccessResponse<T> : GenericResponse<T>
{
    public SuccessResponse(string message, T? data = default(T), int statusCode = 200) : base(true, statusCode, message, data)
    {
    }
}

public class ErrorResponse<T> : GenericResponse<T>
{
    public ErrorResponse(string message, List<Error>? errors = null, int statusCode = 400) : base(false, statusCode, message, default(T), errors)
    {
    }
}

