using SkillSwap.Models;
namespace SkillSwap.DTOs;

public class UserResponse
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;

    public UserResponse(User user)
    {
        Id = user.Id;
        Username = user.Username;
        Email = user.Email;
    }

}

public class UserNameResponse
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;

    public UserNameResponse(User user)
    {
        Id = user.Id;
        Username = user.Username;
    }
}

public class RegisterRequest
{
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class LoginRequest
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class TokenResponse
{
    public string Email { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;

    public TokenResponse(string email, string token, string refreshToken)
    {
        Email = email;
        AccessToken = token;
        RefreshToken = refreshToken;
    }
}

public class RefreshTokenRequest
{
    public string Email { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
}