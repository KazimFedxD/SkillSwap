using System.Text.Json.Serialization;

namespace SkillSwap.Models;

public enum FavourStatus
{
    Draft,
    Requested,
    Accepted,
    Rejected,
    Completed,
}

public class Favour : IEntity
{
    public int Id { get; set; }
    public int RequesterId { get; set; }
    [JsonIgnore]
    public User Requester { get; set; } = null!;
    public int ProviderId { get; set; }
    [JsonIgnore]
    public User Provider { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<ExchangeItem> RequestedItems { get; set; } = new List<ExchangeItem>();
    public int FavourPoints { get; set; }
    public FavourStatus FavourStatus { get; set; } = FavourStatus.Draft;
    public bool IsCompleted { get; set; }
    public bool Active { get; set; }


    public void Validate()
    {
        throw new NotImplementedException();
    }
}