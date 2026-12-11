// ============================================================================
// SkillSwap API TypeScript Contracts (src/types/api.ts)
// Wire Format: camelCase JSON properties, PascalCase string enums, ISO-8601 UTC dates
// ============================================================================

// --- Enums (Serialized as exact PascalCase strings via JsonStringEnumConverter) ---

export type ListingType = 'Offered' | 'Wanted';

export type MatchMode = 'Any' | 'All';

/** Backend enum name: SkillSwap.Models.Status */
export type ExchangeStatus =
  | 'Offered'
  | 'Countered'
  | 'Accepted'
  | 'Rejected'
  | 'PendingVerification'
  | 'Refuted'
  | 'Completed'
  | 'Canceled';

/** Backend enum name: SkillSwap.Models.FavourStatus */
export type FavourStatus =
  | 'Draft'
  | 'Requested'
  | 'Accepted'
  | 'Rejected'
  | 'PendingVerification'
  | 'Refuted'
  | 'Completed'
  | 'Canceled';

export type ReviewTargetType = 'Exchange' | 'Favour';

// --- Standard Response Envelope (DTOs/Response.cs) ---

export interface ApiError {
  type: string;
  message: string;
}

export interface GenericResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T | null;
  errors: ApiError[];
}

// --- Auth DTOs (DTOs/AuthDTOs.cs) ---

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  email: string;
  refreshToken: string;
}

export interface UserResponse {
  id: number;
  username: string;
  email: string;
}

export interface UserNameResponse {
  id: number;
  username: string;
}

export interface TokenResponse {
  email: string;
  accessToken: string;
  refreshToken: string;
}

// --- Category DTOs (DTOs/CategoryDTO.cs) ---

export interface CategoryCreateRequest {
  name: string;
  description: string;
}

export interface CategoryResponse {
  id: number;
  name: string;
  description: string;
  skillCount: number;
}

// --- Skill DTOs (DTOs/SkillDTO.cs) ---

export interface SkillCreateRequest {
  name: string;
  description: string;
  /** Valid range: 1.0 to 5.0 */
  proficiencyLevel: number;
  /** Exact category name (case-insensitive lookup on backend) */
  categoryName: string;
  /** Defaults to 'Offered' on backend if omitted */
  listingType: ListingType;
}

/** Used as optional JSON body for POST /api/Skill?query=... */
export interface SkillFilterRequest {
  categoryName?: string;
  /** Defaults to 0.0 on backend */
  minimumProficiency?: number;
  /** Defaults to 5.0 on backend */
  maximumProficiency?: number;
  /** Non-nullable on backend; defaults to 'Offered' if omitted */
  listingType?: ListingType;
  userEmail?: string;
}

export interface SkillResponse {
  id: number;
  name: string;
  description: string;
  /** Category name string (NOTE: property is 'category', not 'categoryName') */
  category: string;
  proficiencyLevel: number;
  listingType: ListingType;
  userId: number;
  username: string;
  /** Owner email on /api/Skill and /api/User/me; sanitized to "" on GET /api/User/{userId} */
  user: string;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
}

// --- Shared Exchange / Favour Item DTOs (DTOs/ExchangeDTO.cs) ---

export interface ExchangeItemRequest {
  title: string;
  skillId: number;
  note: string;
  /** ISO-8601 UTC date-time string, e.g. "2026-12-20T18:00:00.000Z" */
  deadline: string;
}

/**
 * NOTE: Per-item `points` is intentionally hidden by the backend and omitted from this DTO.
 * Only aggregate totals (`totalOfferedPoints`, `totalRequestedPoints`, `baseAiPoints`, `totalFavourPoints`) are exposed.
 */
export interface ExchangeItemResponse {
  id: number;
  title: string;
  skillId: number;
  skillName: string;
  providerId: number;
  providerEmail: string;
  note: string;
  /** ISO-8601 UTC timestamp */
  deadline: string;
  isCompleted: boolean;
  active: boolean;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
  /** ISO-8601 UTC timestamp, null until updated */
  updatedAt: string | null;
}

export interface RefuteRequest {
  reason?: string | null;
}

// --- Exchange DTOs (DTOs/ExchangeDTO.cs) ---

export interface CreateExchangeRequest {
  title: string;
  /** MUST match the authenticated JWT user's ID (otherwise 403 Forbidden) */
  offerorId: number;
  offereeId: number;
  offeredItems: ExchangeItemRequest[];
  requestedItems: ExchangeItemRequest[];
  offerorDescription: string;
  offereeDescription: string;
}

export interface CounterExchangeRequest {
  /** NOTE: Ignored by controller (route param {exchangeId} is used), but safe to send parent ID */
  parentExchangeId?: number;
  title: string;
  /** Belong to the NEW offeror (i.e., the original offeree who is sending the counter) */
  offeredItems: ExchangeItemRequest[];
  /** Belong to the NEW offeree (i.e., the original offeror) */
  requestedItems: ExchangeItemRequest[];
  offerorDescription: string;
  offereeDescription: string;
}

export interface ExchangeResponse {
  id: number;
  title: string;
  offerorId: number;
  offereeId: number;
  offerorEmail: string;
  offereeEmail: string;
  offerorUsername: string;
  offereeUsername: string;
  offeredItems: ExchangeItemResponse[];
  requestedItems: ExchangeItemResponse[];
  offerorDescription: string;
  offereeDescription: string;
  totalOfferedPoints: number;
  totalRequestedPoints: number;
  exchangeStatus: ExchangeStatus;
  counter: boolean;
  counterNumber: number;
  parentExchangeId: number;
  offerorAcceptance: boolean;
  offereeAcceptance: boolean;
  /** True when Offeror has submitted proof (AI score >= 50%) */
  isOfferedCompleted: boolean;
  /** True when Offeree has submitted proof (AI score >= 50%) */
  isRequestedCompleted: boolean;
  offerorCompletionScore: number;
  offereeCompletionScore: number;
  offerorCompletionScoreNote: string;
  offereeCompletionScoreNote: string;
  offerorProofLinks: string[];
  offerorProofNote: string;
  offereeProofLinks: string[];
  offereeProofNote: string;
  /** Reason why Offeree refuted Offeror's work (cleared when Offeror resubmits proof) */
  offerorRefuteReason: string;
  /** Reason why Offeror refuted Offeree's work (cleared when Offeree resubmits proof) */
  offereeRefuteReason: string;
  /** True when Offeror has verified Offeree's work */
  offerorsOk: boolean;
  /** True when Offeree has verified Offeror's work */
  offereesOk: boolean;
  offerorAwardedPoints: number;
  offereeAwardedPoints: number;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
  /** ISO-8601 UTC timestamp or null */
  updatedAt: string | null;
  /** ISO-8601 UTC timestamp or null (set when Completed) */
  completedAt: string | null;
}

// --- Favour DTOs (DTOs/FavourDTO.cs) ---

export interface CreateFavourDraftRequest {
  providerId: number;
  title: string;
  description: string;
  requestedItems: ExchangeItemRequest[];
}

export interface UpdateFavourDraftRequest {
  /** Valid range: 0 <= extraBonusPoints <= min(baseAiPoints * 2, 100) */
  extraBonusPoints?: number | null;
  title?: string | null;
  description?: string | null;
}

export interface FavourResponse {
  id: number;
  requesterId: number;
  providerId: number;
  requesterUsername: string;
  providerUsername: string;
  title: string;
  description: string;
  requestedItems: ExchangeItemResponse[];
  baseAiPoints: number;
  extraBonusPoints: number;
  /** baseAiPoints + extraBonusPoints (amount escrowed from requester on Submit) */
  totalFavourPoints: number;
  /** Preview of max FavourPoints provider can earn at 100% score (1.5x uncapped, 1.0x capped) */
  providerDisplayFavourPoints: number;
  /** Preview of max ReputationScore provider can earn at 100% score (2.0x uncapped, 1.0x capped) */
  providerDisplayReputationPoints: number;
  /** Dynamically evaluated before completion; frozen at completion */
  antiFarmingCapped: boolean;
  favourStatus: FavourStatus;
  isProviderCompleted: boolean;
  requesterVerified: boolean;
  completionScore: number;
  completionScoreNote: string;
  proofLinks: string[];
  proofNote: string;
  refuteReason: string;
  awardedFavourPoints: number;
  awardedReputationPoints: number;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
  /** ISO-8601 UTC timestamp or null */
  updatedAt: string | null;
  /** ISO-8601 UTC timestamp or null (set when Completed) */
  completedAt: string | null;
}

// --- Review DTOs (DTOs/ReviewDTO.cs) ---

export interface CreateReviewRequest {
  targetType: ReviewTargetType;
  targetId: number;
  /** Valid range: 1.0 to 5.0 */
  rating: number;
  /** Max 1000 characters */
  comment: string;
}

export interface ReviewResponse {
  id: number;
  targetType: ReviewTargetType;
  targetId: number;
  reviewerId: number;
  reviewerUsername: string;
  revieweeId: number;
  revieweeUsername: string;
  rating: number;
  comment: string;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
}

// --- User, Portfolio & Leaderboard DTOs (DTOs/UserDTO.cs) ---

export interface UpdateProfileRequest {
  /** Optional; if provided, must be non-empty and <= 50 chars */
  username?: string | null;
  /** Optional; max 500 chars */
  bio?: string | null;
}

export interface PortfolioItemResponse {
  /** "Exchange" or "Favour" */
  sourceType: 'Exchange' | 'Favour';
  sourceId: number;
  title: string;
  partnerId: number;
  partnerUsername: string;
  skills: string[];
  categories: string[];
  /** Awarded points (for Favours, this is awardedReputationPoints) */
  pointsEarned: number;
  completionScore: number;
  aiSummary: string;
  proofLinks: string[];
  /** ISO-8601 UTC timestamp */
  completedAt: string;
}

export interface PublicUserProfileResponse {
  id: number;
  username: string;
  bio: string;
  reputationScore: number;
  rating: number;
  ratingCount: number;
  /** ISO-8601 UTC timestamp */
  createdAt: string;
  completedExchangesCount: number;
  /** Counts completed favours where this user was the Provider */
  completedFavoursCount: number;
  /** Note: skill.user (email) is sanitized to "" on public profiles */
  offeredSkills: SkillResponse[];
  /** Note: skill.user (email) is sanitized to "" on public profiles */
  wantedSkills: SkillResponse[];
  reviews: ReviewResponse[];
  portfolio: PortfolioItemResponse[];
}

/** Private profile returned ONLY by GET/PUT /api/User/me */
export interface MyProfileResponse extends PublicUserProfileResponse {
  /** Private /me-only field */
  email: string;
  /** Private /me-only spendable wallet balance */
  favourPoints: number;
  /** Private /me-only admin role flag */
  isAdmin: boolean;
}

export interface LeaderboardEntryResponse {
  rank: number;
  userId: number;
  username: string;
  reputationScore: number;
  rating: number;
  ratingCount: number;
  completedTasksCount: number;
  /** Most frequent category among user's Offered skills, or null if none */
  primaryCategory: string | null;
}
