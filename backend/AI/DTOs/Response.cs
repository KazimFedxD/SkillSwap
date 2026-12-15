using System.Text.Json;
using System.Text.Json.Serialization;

namespace SkillSwap.AI.DTOs;

public sealed class AiApiResponse
{
    private static readonly JsonSerializerOptions ParseOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        AllowTrailingCommas = true
    };

    public string RequestType { get; init; } = string.Empty;
    public string Model { get; init; } = string.Empty;
    public string? StopReason { get; init; }
    public string Thinking { get; init; } = string.Empty;
    public string RawText { get; init; } = string.Empty;
    public string JsonContent { get; init; } = string.Empty;
    public long InputTokens { get; init; }
    public long OutputTokens { get; init; }

    public T ParseContent<T>() where T : class
    {
        if (string.IsNullOrWhiteSpace(JsonContent))
            throw new JsonException($"AI response for '{RequestType}' contained no extractable JSON content.");

        T? parsed = JsonSerializer.Deserialize<T>(JsonContent, ParseOptions);
        if (parsed is null)
            throw new JsonException($"AI response for '{RequestType}' deserialized to null for type '{typeof(T).Name}'.");

        return parsed;
    }
}

public class AiExchangeValuationResult
{
    public List<int> OfferedItemPoints { get; set; } = new();
    public List<int> RequestedItemPoints { get; set; } = new();
    public int OfferorBonusPoints { get; set; }
    public int OffereeBonusPoints { get; set; }
    public string Note { get; set; } = string.Empty;
}

public class AiFavourValuationResult
{
    public List<int> RequestedItemPoints { get; set; } = new();
    public int BonusPoints { get; set; }
    public string Note { get; set; } = string.Empty;
}

public class AiProofEvaluationResult
{
    public double Score { get; set; }
    public string Summary { get; set; } = string.Empty;
}
