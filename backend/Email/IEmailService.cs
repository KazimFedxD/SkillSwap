using SkillSwap.Email.EmailModels;

namespace SkillSwap.Email;

public interface IEmailService
{
    Task SendEmailAsync(string to, string subject, EmailModel body, CancellationToken cancellationToken = default);
}