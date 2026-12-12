using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

using SkillSwap.DTOs;
using SkillSwap.Email;
using SkillSwap.Email.EmailModels;
using SkillSwap.Models;

using SkillSwap.Data;
using System.Text;
using System.Security.Cryptography;

namespace SkillSwap.Services;

public class AuthService(DataManager db, IConfiguration configuration, IEmailService emailService) : IAuthService
{

    private readonly PasswordHasher<User> passwordHasher = new PasswordHasher<User>();
    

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

        int expireDays = configuration.GetValue<int?>("Jwt:ExpireDays") ?? 1;
        if (expireDays <= 0)
            expireDays = 1;

        var tokenDescriptor = new JwtSecurityToken(
            issuer: configuration.GetValue<string>("Jwt:Issuer"),
            audience: configuration.GetValue<string>("Jwt:Audience"),
            claims: claims,
            expires: DateTime.UtcNow.AddDays(expireDays),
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

    private string GenerateAndSaveRefreshToken(User user)
    {
        var refreshToken = CreateRefreshToken();
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        user.UpdatedAt = DateTime.UtcNow;
        db.Users.Update(user);
        db.SaveChanges();
        return refreshToken;
    }
    
    private User? ValidateRefreshToken(string email, string refreshToken)
    {
        var user = db.GetUserByEmail(email);
        if (user == null || user.RefreshToken != refreshToken || !user.RefreshTokenExpiryTime.HasValue || user.RefreshTokenExpiryTime.Value.ToUniversalTime() <= DateTime.UtcNow)
            return null;
        
        return user;
    }


    public async Task<UserResponse?> CreateAccountAsync(string username, string email, string password, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentException("Password is required.", nameof(password));

        if (db.GetUserByEmail(email) != null)
            throw new InvalidOperationException("User with this email already exists.");

        User user = new User
        {
            Username = username,
            Email = email,
            FavourPoints = 0,
            ReputationScore = 0,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        string hashedPassword = passwordHasher.HashPassword(user, password);
        user.PasswordHash = hashedPassword;
        db.Users.Add(user);
        db.SaveChanges();

        await emailService.SendEmailAsync(
            user.Email,
            "Welcome to SkillSwap!",
            new Welcome
            {
                name = user.Username,
                RecipientName = user.Username,
                ActionUrl = "/marketplace"
            },
            cancellationToken);

        return new UserResponse(user);
    }

    public TokenResponse? Authenticate(string email, string password)
    {
        if (email == null)
            throw new ArgumentNullException(nameof(email), "Email must be provided.");
        if (password == null)
            throw new ArgumentNullException(nameof(password), "Password must be provided.");
        
        if (db.GetUserByEmail(email) is not User user)
            throw new InvalidOperationException("Invalid credentials.");
        
        if (!checkPassword(user, password))
            throw new InvalidOperationException("Invalid credentials.");
        
        string accesstoken = CreateToken(user);
        string refreshToken = GenerateAndSaveRefreshToken(user);

        return new TokenResponse(user.Email, accesstoken, refreshToken);

    }

    public TokenResponse? RefreshToken(string email, string refreshToken)
    {
        if (email == null)
            throw new ArgumentNullException(nameof(email), "Email must be provided.");
        if (refreshToken == null)
            throw new ArgumentNullException(nameof(refreshToken), "Refresh token must be provided.");
        
        var user = ValidateRefreshToken(email, refreshToken);
        if (user == null)
            throw new InvalidOperationException("Invalid refresh token.");
        
        string newAccessToken = CreateToken(user);
        string newRefreshToken = GenerateAndSaveRefreshToken(user);
        
        return new TokenResponse(user.Email, newAccessToken, newRefreshToken);
    }
}