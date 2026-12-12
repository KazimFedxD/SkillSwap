using Microsoft.Extensions.Options;

using MimeKit;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using RazorLight;

using SkillSwap.Email.EmailModels;


namespace SkillSwap.Email;

public class EmailService(IRazorLightEngine razorEngine, IOptions<EmailSettings> settings, ILogger<EmailService> logger) : IEmailService
{
    private readonly EmailSettings _settings = settings.Value;

    private void ApplyDefaults(EmailModel model)
    {
        if (string.IsNullOrWhiteSpace(model.AppUrl))
            model.AppUrl = _settings.AppUrl.TrimEnd('/');

        if (string.IsNullOrWhiteSpace(model.SupportEmail))
            model.SupportEmail = !string.IsNullOrWhiteSpace(_settings.SupportEmail)
                ? _settings.SupportEmail
                : _settings.SenderEmail;

        if (string.IsNullOrWhiteSpace(model.ActionUrl))
        {
            model.ActionUrl = model.AppUrl;
        }
        else if (model.ActionUrl.StartsWith('/'))
        {
            // Lets callers pass relative paths like "/exchanges/42"
            model.ActionUrl = $"{model.AppUrl.TrimEnd('/')}{model.ActionUrl}";
        }
    }

    public async Task<string> RenderTemplate(EmailModel model, CancellationToken cancellationToken = default)
    {
        ApplyDefaults(model);
        string templateKey = $"{model.GetType().Name}.cshtml";
        string templatePath = Path.Combine(AppContext.BaseDirectory, "Email", "Templates", templateKey);

        string templateContent = await File.ReadAllTextAsync(templatePath, cancellationToken);
        string renderedContent = await razorEngine.CompileRenderStringAsync(templatePath, templateContent, model);

        return renderedContent;
    }

    public async Task SendEmailAsync(string to, string subject, EmailModel model, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(to))
        {
            logger.LogWarning("Skipping email '{Template}' because recipient address is empty.", model.GetType().Name);
            return;
        }

        if (string.IsNullOrWhiteSpace(_settings.Host) ||
            string.IsNullOrWhiteSpace(_settings.SenderEmail) ||
            string.IsNullOrWhiteSpace(_settings.Username) ||
            string.IsNullOrWhiteSpace(_settings.Password))
        {
            logger.LogWarning(
                "Skipping email '{Template}' to '{Recipient}' because SMTP settings (Host/SenderEmail/Username/Password) are not fully configured.",
                model.GetType().Name,
                to);
            return;
        }

        try
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(_settings.SenderName, _settings.SenderEmail));
            message.To.Add(MailboxAddress.Parse(to));
            message.Subject = subject;

            string body = await RenderTemplate(model, cancellationToken);
            message.Body = new BodyBuilder { HtmlBody = body }.ToMessageBody();

            using var client = new SmtpClient();
            await client.ConnectAsync(_settings.Host, _settings.Port, SecureSocketOptions.StartTls, cancellationToken);
            await client.AuthenticateAsync(_settings.Username, _settings.Password, cancellationToken);
            await client.SendAsync(message, cancellationToken);
            await client.DisconnectAsync(true, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            logger.LogWarning("Email '{Template}' to '{Recipient}' was canceled before SMTP delivery completed.", model.GetType().Name, to);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to send email '{Template}' to '{Recipient}' with subject '{Subject}'.", model.GetType().Name, to, subject);
        }
    }
}