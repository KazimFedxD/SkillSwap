namespace SkillSwap.Email.EmailModels;

// Shared base for all Favour emails
public abstract class FavourEmailBase : EmailModel
{
    public int FavourId { get; set; }
    public string FavourTitle { get; set; } = string.Empty;
    public string OtherPartyName { get; set; } = string.Empty;
}

// --- Requested (Draft Submitted & Points Escrowed) ---
public abstract class FavourRequestedBase : FavourEmailBase
{
    public string Description { get; set; } = string.Empty;
    public List<string> RequestedSkillTitles { get; set; } = new();
    public int TotalFavourPoints { get; set; }          // Escrowed from Requester
    public int ProviderRewardFavourPoints { get; set; } // 1.5x (or 1x if capped)
    public int ProviderRewardReputation { get; set; }   // 2.0x (or 1x if capped)
}

public class FavourRequestedRequester : FavourRequestedBase { }
public class FavourRequestedProvider : FavourRequestedBase { }

// --- Accepted ---
public abstract class FavourAcceptedBase : FavourEmailBase
{
    public int TotalFavourPoints { get; set; }
}

public class FavourAcceptedRequester : FavourAcceptedBase { }
public class FavourAcceptedProvider : FavourAcceptedBase { }

// --- Rejected & Canceled ---
public class FavourRejected : FavourEmailBase
{
    public int RefundedFavourPoints { get; set; }
}

public class FavourCanceledRequester : FavourEmailBase
{
    public int RefundedFavourPoints { get; set; } // 0 if canceled in Draft, TotalFavourPoints if Requested
}

public class FavourCanceledProvider : FavourEmailBase { }

// --- Proof Submitted & AI Scored (Starts Verification for Requester) ---
public abstract class FavourProofSubmittedBase : FavourEmailBase
{
    public double AiCompletionScore { get; set; }
    public string AiSummary { get; set; } = string.Empty;
    public List<string> ProofLinks { get; set; } = new();
    public string ProofNote { get; set; } = string.Empty;
}

public class FavourProofSubmittedProvider : FavourProofSubmittedBase { }
public class FavourProofSubmittedRequester : FavourProofSubmittedBase { }

// --- Refuted ---
public class FavourRefuted : FavourEmailBase
{
    public string RefuteReason { get; set; } = string.Empty;
}

// --- Verified & Completed ---
public class FavourCompletedProvider : FavourEmailBase
{
    public double AiCompletionScore { get; set; }
    public int AwardedFavourPoints { get; set; }
    public int AwardedReputationPoints { get; set; }
    public int NewFavourPoints { get; set; }
    public int NewReputationScore { get; set; }
    public bool AntiFarmingCapped { get; set; }
}

public class FavourCompletedRequester : FavourEmailBase
{
    public double AiCompletionScore { get; set; }
    public int TotalFavourPointsSpent { get; set; }
}