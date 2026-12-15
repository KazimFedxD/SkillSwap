namespace SkillSwap.AI;

public class AISettings
{
    public string baseUrl { get; set; } = "https://api.anthropic.com";
    public string apiKey { get; set; } = string.Empty;
    public string modelName { get; set; } = string.Empty;
    public int timeout { get; set; } = 60000;
    public long maxTokens { get; set; } = 4096;
}
