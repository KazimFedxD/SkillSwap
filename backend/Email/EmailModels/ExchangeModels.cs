namespace SkillSwap.Email.EmailModels;

// Shared base for all Exchange emails
public abstract class ExchangeEmailBase : EmailModel
{
    public int ExchangeId { get; set; }
    public string ExchangeTitle { get; set; } = string.Empty;
    public string OtherPartyName { get; set; } = string.Empty;
}

// --- Proposed ---
public abstract class ExchangeProposedBase : ExchangeEmailBase
{
    public string OfferorDescription { get; set; } = string.Empty;
    public string OffereeDescription { get; set; } = string.Empty;
    public List<string> OfferedSkillTitles { get; set; } = new();
    public List<string> RequestedSkillTitles { get; set; } = new();
    public int TotalOfferedPoints { get; set; }
    public int TotalRequestedPoints { get; set; }
}

public class ExchangeProposedOfferor : ExchangeProposedBase { }
public class ExchangeProposedOfferee : ExchangeProposedBase { }

// --- Countered ---
public abstract class ExchangeCounteredBase : ExchangeProposedBase
{
    public int ParentExchangeId { get; set; }
    public int CounterNumber { get; set; }
}

public class ExchangeCounteredOfferor : ExchangeCounteredBase { }
public class ExchangeCounteredOfferee : ExchangeCounteredBase { }

// --- Accepted ---
public abstract class ExchangeAcceptedBase : ExchangeEmailBase
{
    public int TotalOfferedPoints { get; set; }
    public int TotalRequestedPoints { get; set; }
}

public class ExchangeAcceptedOfferor : ExchangeAcceptedBase { }
public class ExchangeAcceptedOfferee : ExchangeAcceptedBase { }

// --- Rejected & Canceled ---
public class ExchangeRejected : ExchangeEmailBase { }
public class ExchangeCanceledOfferor : ExchangeEmailBase { }
public class ExchangeCanceledOfferee : ExchangeEmailBase { }

// --- Proof Submitted & AI Scored ---
public abstract class ExchangeProofSubmittedBase : ExchangeEmailBase
{
    public double AiCompletionScore { get; set; }
    public string AiSummary { get; set; } = string.Empty;
    public List<string> ProofLinks { get; set; } = new();
    public string ProofNote { get; set; } = string.Empty;
}

public class ExchangeProofSubmittedSubmitter : ExchangeProofSubmittedBase { }
public class ExchangeProofSubmittedPartner : ExchangeProofSubmittedBase { }

// --- Verification Stage Started (Both Sides Submitted) ---
public class ExchangeVerificationStarted : ExchangeEmailBase
{
    public double YourAiScore { get; set; }
    public double PartnerAiScore { get; set; }
}

// --- Partner Accepted Verification ---
public class ExchangeVerifiedPartner : ExchangeEmailBase
{
    public bool WaitingOnYourVerification { get; set; }
}

// --- Partner Refuted ---
public class ExchangeRefuted : ExchangeEmailBase
{
    public string RefuteReason { get; set; } = string.Empty;
}

// --- Fully Completed (Both Verified & Points Awarded) ---
public class ExchangeCompleted : ExchangeEmailBase
{
    public double AiCompletionScore { get; set; }
    public int AwardedPoints { get; set; }
    public int NewReputationScore { get; set; }
    public int NewFavourPoints { get; set; }
}