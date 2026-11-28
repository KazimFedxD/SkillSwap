using SkillSwap.DTOs;

namespace SkillSwap.Services;


public interface IAuthService
{
    Task<UserResponse?> CreateAccount(string username, string email, string password);
    Task<TokenResponse?> Authenticate(string email, string password);
    Task<TokenResponse?> RefreshToken(string email, string refreshToken); 
}