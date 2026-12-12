using SkillSwap.DTOs;

namespace SkillSwap.Services;


public interface IAuthService
{
    Task<UserResponse?> CreateAccountAsync(string username, string email, string password, CancellationToken cancellationToken = default);
    TokenResponse? Authenticate(string email, string password);
    TokenResponse? RefreshToken(string email, string refreshToken); 
}