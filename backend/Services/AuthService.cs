using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

using SkillSwap.DTOs;
using SkillSwap.Models;

using SkillSwap.Data;
using System.Text;
using System.Security.Cryptography;

namespace SkillSwap.Services;

public class AuthService(AppDBContext context, IConfiguration configuration) : IAuthService
{

    private readonly PasswordHasher<User> passwordHasher = new PasswordHasher<User>();

    private async Task<User?> GetUserByEmailAsync(string email) => await context.Users.FirstOrDefaultAsync(u => u.Email == email);
    

    private bool checkPassword(User user, string password)
    {
        var passwordVerificationResult = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        return passwordVerificationResult == PasswordVerificationResult.Success;
    }

    private string CreateToken(User user)
    {

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.IsAdmin ? "Admin" : "User")
        };

        var jwtKey = configuration.GetValue<string>("Jwt:Key")
            ?? throw new InvalidOperationException("Jwt:Key configuration value is missing.");

        if (jwtKey.Length < 64)
            throw new InvalidOperationException("Jwt:Key must be at least 64 characters (512 bits) for HMAC-SHA512.");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));

        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512);

        var tokenDescriptor = new JwtSecurityToken(
            issuer: configuration.GetValue<string>("Jwt:Issuer"),
            audience: configuration.GetValue<string>("Jwt:Audience"),
            claims: claims,
            expires: DateTime.Now.AddDays(1),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
    }

    private string CreateRefreshToken()
    {
        var randomNumber = new byte[32];
        using (var rng = RandomNumberGenerator.Create())
        {
            rng.GetBytes(randomNumber);
            return Convert.ToBase64String(randomNumber);
        }
    }

    private async Task<string> GenerateAndSaveRefreshToken(User user)
    {
        var refreshToken = CreateRefreshToken();
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.Now.AddDays(7); // Set refresh token
        context.Users.Update(user);
        await context.SaveChangesAsync();
        return refreshToken;
    }
    
    private async Task<User?> ValidateRefreshToken(string email, string refreshToken)
    {
        var user = await GetUserByEmailAsync(email);
        if (user == null || user.RefreshToken != refreshToken || user.RefreshTokenExpiryTime <= DateTime.Now)
            return null;
        
        return user;
    }


    public async Task<UserResponse?> CreateAccount(string username, string email, string password)
    {

        if (await GetUserByEmailAsync(email) != null)
            throw new InvalidOperationException("User with this email already exists.");
        

        User user = new User
        {
            Username = username,
            Email = email
        };
        string hashedPassword = passwordHasher.HashPassword(new User(), password);
        user.PasswordHash = hashedPassword;
        context.Users.Add(user);
        await context.SaveChangesAsync();

        return new UserResponse(user);
    }

    public async Task<TokenResponse?> Authenticate(string email, string password)
    {
        if (email == null || password == null)
            throw new ArgumentNullException("Email and password must be provided.");
        
        if (await GetUserByEmailAsync(email) is not User user)
            throw new InvalidOperationException("Invalid credentials.");
        
        if (!checkPassword(user, password))
            throw new InvalidOperationException("Invalid credentials.");
        
        string accesstoken = CreateToken(user);
        string refreshToken = await GenerateAndSaveRefreshToken(user);

        return new TokenResponse(user.Email, accesstoken, refreshToken);

    }

    public async Task<TokenResponse?> RefreshToken(string email, string refreshToken)
    {
        if (email == null || refreshToken == null)
            throw new ArgumentNullException("Email and refresh token must be provided.");
        
        var user = await ValidateRefreshToken(email, refreshToken);
        if (user == null)
            throw new InvalidOperationException("Invalid refresh token.");
        
        string newAccessToken = CreateToken(user);
        string newRefreshToken = await GenerateAndSaveRefreshToken(user);
        
        return new TokenResponse(user.Email, newAccessToken, newRefreshToken);
    }
}