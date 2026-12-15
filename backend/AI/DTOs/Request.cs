using System.Text.Json.Serialization;
using SkillSwap.Models;

namespace SkillSwap.AI.DTOs;

public abstract class AiRequest
{
    public virtual IReadOnlyList<AiImageAttachment> GetImages() => Array.Empty<AiImageAttachment>();
}

public sealed class AiImageAttachment
{
    public string FileName { get; init; } = string.Empty;
    public string MediaType { get; init; } = string.Empty;
    public string Base64Data { get; init; } = string.Empty;
}

public sealed class AiDeliverableItem
{
    public int Index { get; init; }
    public string Title { get; init; } = string.Empty;
    public string SkillName { get; init; } = string.Empty;
    public string CategoryName { get; init; } = string.Empty;
    public float SkillProficiency { get; init; }
    public string Note { get; init; } = string.Empty;
    public string Deadline { get; init; } = string.Empty;

    public static AiDeliverableItem FromExchangeItem(ExchangeItem item, int index) => new()
    {
        Index = index,
        Title = item.Title,
        SkillName = item.Skill?.Name ?? string.Empty,
        CategoryName = item.Skill?.Category?.Name ?? string.Empty,
        SkillProficiency = item.Skill?.ProficiencyLevel ?? 0f,
        Note = item.Note,
        Deadline = item.Deadline == default ? string.Empty : item.Deadline.ToString("yyyy-MM-dd")
    };
}

public sealed class ExchangeValuationRequest : AiRequest
{
    public string Title { get; set; } = string.Empty;
    public string OfferorDescription { get; set; } = string.Empty;
    public List<AiDeliverableItem> OfferedItems { get; set; } = new();
    public string OffereeDescription { get; set; } = string.Empty;
    public List<AiDeliverableItem> RequestedItems { get; set; } = new();
}

public sealed class FavourValuationRequest : AiRequest
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<AiDeliverableItem> RequestedItems { get; set; } = new();
}

public sealed class ProofEvaluationRequest : AiRequest
{
    public string TaskDescription { get; set; } = string.Empty;
    public List<AiDeliverableItem> Deliverables { get; set; } = new();
    public string DeliveryNote { get; set; } = string.Empty;
    public int AttachedImageCount => Images.Count;

    [JsonIgnore]
    public List<AiImageAttachment> Images { get; set; } = new();

    public override IReadOnlyList<AiImageAttachment> GetImages() => Images;
}
