namespace SkillSwap.DTOs;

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
