using Microsoft.Extensions.Options;

namespace SkillSwap.Email;

public class EmailService(IOptions<EmailSettings> settings) : IEmailService
{
    public Task SendEmailAsync(string to, string subject, string body)
    {
        throw new NotImplementedException();
    }
}