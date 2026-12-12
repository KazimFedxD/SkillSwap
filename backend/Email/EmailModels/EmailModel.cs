namespace SkillSwap.Email.EmailModels;

public abstract class EmailModel
{
    public string RecipientName { get; set; } = string.Empty;
    public string AppUrl { get; set; } = string.Empty;
    public string SupportEmail { get; set; } = string.Empty;
    public string ActionUrl { get; set; } = string.Empty;
}

