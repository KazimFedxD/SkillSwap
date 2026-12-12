namespace SkillSwap.Email;

public class EmailSettings
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; }
    public string SenderEmail { get; set; } = string.Empty;
    public string SenderName { get; set; } = "SkillSwap";
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;

    public string AppUrl { get; set; } = string.Empty;
    public string SupportEmail { get; set; } = string.Empty;   
}