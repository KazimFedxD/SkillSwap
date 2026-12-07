using SkillSwap.DTOs;

namespace SkillSwap.Services;


public interface IAuthService
{
    UserResponse? CreateAccount(string username, string email, string password);
    TokenResponse? Authenticate(string email, string password);
    TokenResponse? RefreshToken(string email, string refreshToken); 
}