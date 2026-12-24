using Scalar.AspNetCore;
using System.Text;
using System.Text.Json.Serialization;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

using RazorLight;

using SkillSwap.Data;
using SkillSwap.Services;
using SkillSwap.Email;
using SkillSwap.AI;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Allowed browser origins come from configuration (Cors:AllowedOrigins) so the
// hosted deployment and local dev can differ without a code change.
var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:5173", "http://localhost:3000", "http://localhost:5174" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendCors", policy =>
    {
        policy.WithOrigins(corsOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Add services to the container.
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ISkillService, SkillService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<IExchangeService, ExchangeService>();
builder.Services.AddScoped<IFavourService, FavourService>();
builder.Services.AddScoped<IReviewService, ReviewService>();
builder.Services.AddScoped<IUserService, UserService>();


builder.Services.AddSingleton<DataManager>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options => {
    options.TokenValidationParameters = new TokenValidationParameters {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] 
            ?? throw new InvalidOperationException("Jwt:Key configuration value is missing.")))
    };
});

// RazorLight throws while constructing the engine if its template root is missing.
// A published output that did not carry Email/Templates therefore turned every
// request that touches email (login included) into a 500. Resolve the folder
// from the content root first, fall back to the publish directory, and never
// hand RazorLight a path that does not exist.
var contentRoot = builder.Environment.ContentRootPath;

builder.Services.AddSingleton<IRazorLightEngine>(_ =>
{
    var candidates = new[]
    {
        Path.Combine(contentRoot, "Email", "Templates"),
        Path.Combine(AppContext.BaseDirectory, "Email", "Templates"),
    };

    var templatesDir = candidates.FirstOrDefault(Directory.Exists) ?? candidates[^1];

    // An empty folder keeps RazorLight happy; a missing template then fails
    // inside the email service, which logs it and carries on.
    Directory.CreateDirectory(templatesDir);

    return new RazorLightEngineBuilder()
        .UseFileSystemProject(templatesDir)
        .UseMemoryCachingProvider()
        .Build();
});

builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("EmailSettings"));


builder.Services.AddScoped<IEmailService, EmailService>();

builder.Services.Configure<AISettings>(builder.Configuration.GetSection("AISettings"));

builder.Services.AddSingleton<IAiService, AiService>();


var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

// TLS is terminated at the Cloudflare edge, so behind the tunnel the app only
// ever receives plain HTTP. Redirecting there would bounce the request forever.
// Only redirect when the app is actually serving HTTPS itself.
if (builder.Configuration.GetValue("HttpsRedirection:Enabled", app.Environment.IsDevelopment()))
{
    app.UseHttpsRedirection();
}

app.UseCors("FrontendCors");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "skillswap-api" }));

app.Run();
