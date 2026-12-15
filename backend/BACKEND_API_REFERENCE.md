# SkillSwap Backend API & Architecture Reference

> **Target Framework:** `.NET 10` (`net10.0`) ASP.NET Core Web API (`backend/backend.csproj`)
> **Base URL (Development):** `http://localhost:5147` / `https://localhost:7090`
> **OpenAPI / Scalar UI (Development):** `/openapi/v1.json` and `/scalar`

---

## 1. Architecture & Scope Overview

### Persistence (`DataManager` & `DataSet<T>`)
- **Storage Engine:** Synchronous singleton `DataManager` (`backend/Data/DataManager.cs`) backed by `DataSet<T>` (`backend/Data/DataSet.cs`) storing camelCase JSON files under `backend/Data/Data/`:
  - `users.json`
  - `categories.json` (auto-seeds `Programming`, `Design`, `Marketing` if empty; `SyncCategorySkillCounts()` reconciles `SkillCount` at startup)
  - `skills.json`
  - `exchanges.json`
  - `favours.json`
  - `reviews.json`
- **Hydration & Persistence:** `[JsonIgnore]` navigation properties are hydrated once at startup via `FillSkillFromId()`, `FillExchangeFromIds()`, `FillFavourFromIds()`, and `FillReviewFromIds()`. Mutations (`Add`, `Update`, `Remove`) validate entities in memory; `DataManager.SaveChanges()` acquires `_lock` and atomically writes all datasets via `.tmp`/`.bak` swap.
- **No Disk Storage for Proof Files:** Proof endpoints accept `List<IFormFile>?` via `multipart/form-data`, validate files in memory (`ProofValidator`), pass them to `await IAiService.EvaluateProofAsync(...)`, and persist only `ProofLinks`, `ProofNote`, AI score, and AI summary in JSON.

### Authentication, CORS & Serialization (`Program.cs`)
- **JWT Bearer Auth:** HMAC-SHA512 (`Jwt:Key` >= 64 chars, `Jwt:Issuer`, `Jwt:Audience`, `Jwt:ExpireDays` defaulting to `1` day; UTC timestamps). Claims issued: `ClaimTypes.NameIdentifier` (user ID), `ClaimTypes.Name` (username), `ClaimTypes.Email`, `ClaimTypes.Role` (`"Admin"` or `"User"`). Refresh tokens expire after 7 days (UTC) and rotate on refresh.
- **CORS (`FrontendCors`):** Allows `http://localhost:5173`, `http://localhost:3000`, `http://localhost:5174` with any header and any HTTP method.
- **Middleware Order:** `UseHttpsRedirection()` → `UseCors("FrontendCors")` → `UseAuthentication()` → `UseAuthorization()` → `MapControllers()`.
- **JSON Enums:** Both MVC (`AddJsonOptions`) and `DataSet<T>` register `JsonStringEnumConverter`, so all API payloads and disk JSON use **string** enum values.
- **Standard Envelope (`DTOs/Response.cs`):** Every endpoint returns `GenericResponse<T>`:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Human-readable status message",
    "data": {},
    "errors": []
  }
  ```
  Error responses set `success: false`, `data: null`, and populate `errors: [{ "type": "...", "message": "..." }]`.

### Intentionally Deferred / Stubbed Components
- **Email (`backend/Email/`):** Deferred (out of scope). Registered in `Program.cs` (`EmailSettings`, `IRazorLightEngine`, `IEmailService`), untouched and not injected into any service or controller.
- **AI Evaluation (`backend/AI/`):** Powered by the official `Anthropic` C# SDK (`v13.21.0`) configured via `AISettings` (`baseUrl`, `apiKey`, `modelName`, `timeout`, `maxTokens`) and registered as a singleton. Prompts live solely in `backend/AI/AiPrompts.cs` and are resolved by request DTO type name (`backend/AI/DTOs/Request.cs` → `AiApiResponse` in `backend/AI/DTOs/Response.cs`). Thinking blocks and `<think>` tags are stripped cleanly before JSON parsing.

---

## 2. Models & Enums Reference

All models implement `IEntity` (`int Id { get; set; }`, `void Validate()`) under `namespace SkillSwap.Models;`.

### Enums (Serialized as Strings)
| Enum | File | Valid String Values |
| --- | --- | --- |
| `ListingType` | `Models/Skill.cs` | `"Offered"`, `"Wanted"` |
| `MatchMode` | `Services/ISkillService.cs` | `"Any"`, `"All"` |
| `Status` | `Models/Exchange.cs` | `"Offered"`, `"Countered"`, `"Accepted"`, `"Rejected"`, `"PendingVerification"`, `"Refuted"`, `"Completed"`, `"Canceled"` |
| `FavourStatus` | `Models/Favour.cs` | `"Draft"`, `"Requested"`, `"Accepted"`, `"Rejected"`, `"PendingVerification"`, `"Refuted"`, `"Completed"`, `"Canceled"` |
| `ReviewTargetType` | `Models/Review.cs` | `"Exchange"`, `"Favour"` |

### Domain Models
- **`User` (`Models/User.cs`):** `Id`, `Username` (max 50), `Email`, `PasswordHash`, `Bio` (max 500, default `""`), `ReputationScore` (`0`), `FavourPoints` (`0`), `Rating` (`0.0`–`5.0`), `RatingCount` (`0`), `IsAdmin` (`false`), `RefreshToken`, `RefreshTokenExpiryTime`, `CreatedAt`, `UpdatedAt`.
- **`Category` (`Models/Category.cs`):** `Id`, `Name`, `Description`, `SkillCount` (synced automatically with `Skills`).
- **`Skill` (`Models/Skill.cs`):** `Id`, `Name`, `Description`, `ProficiencyLevel` (`1.0`–`5.0`), `ListingType`, `CategoryId`, `UserId`, `[JsonIgnore] Category`, `[JsonIgnore] User`, `CreatedAt`, `UpdatedAt`.
- **`ExchangeItem` (`Models/Exchange.cs`):** Embedded in `Exchange` (`OfferedItems`/`RequestedItems`) and `Favour` (`RequestedItems`). Fields: `Id` (unique sequentially across an exchange: `1..M` offered, `M+1..M+N` requested; `1..N` in favours), `Title`, `SkillId`, `ProviderId`, `Note`, `Points` *(hidden in API item DTOs)*, `Deadline`, `IsCompleted`, `Active`, `CreatedAt`, `UpdatedAt`.
- **`Exchange` (`Models/Exchange.cs`):** `Id`, `Title`, `OfferorId`, `OffereeId`, `OfferedItems`, `RequestedItems`, `OfferorDescription`, `OffereeDescription`, `OfferorBonusPoints`, `OffereeBonusPoints`, computed `TotalOfferedPoints`/`TotalRequestedPoints`, `ExchangeStatus`, `IsOfferedCompleted`, `IsRequestedCompleted`, `OfferorCompletionScore`, `OffereeCompletionScore`, `OfferorCompletionScoreNote`, `OffereeCompletionScoreNote`, `OfferorProofLinks`, `OfferorProofNote`, `OffereeProofLinks`, `OffereeProofNote`, `OfferorRefuteReason`, `OffereeRefuteReason`, `OfferorAwardedPoints`, `OffereeAwardedPoints`, `Counter`, `CounterNumber`, `ParentExchangeId`, `OfferorAcceptance`, `OffereeAcceptance`, `OfferorsOk` *(Offeror verified Offeree's work)*, `OffereesOk` *(Offeree verified Offeror's work)*, `CreatedAt`, `UpdatedAt`, `CompletedAt`.
- **`Favour` (`Models/Favour.cs`):** `Id`, `RequesterId`, `ProviderId`, `Title`, `Description`, `RequestedItems`, `AiBonusPoints`, `ExtraBonusPoints`, computed `BaseAiPoints`/`TotalFavourPoints`, `FavourStatus`, `IsProviderCompleted`, `RequesterVerified`, `CompletionScore`, `CompletionScoreNote`, `ProofLinks`, `ProofNote`, `RefuteReason`, `AntiFarmingCapped`, `AwardedFavourPoints`, `AwardedReputationPoints`, `CreatedAt`, `UpdatedAt`, `CompletedAt`.
- **`Review` (`Models/Review.cs`):** `Id`, `TargetType`, `TargetId`, `ReviewerId`, `RevieweeId`, `Rating` (`1.0`–`5.0`), `Comment` (max 1000), `CreatedAt`.

---

## 3. Services Reference

All feature services are registered as **Scoped** in `Program.cs`. Methods are synchronous except `IAiService` and the 5 AI-consuming workflows (`ExchangeService.CreateExchangeAsync`, `CounterExchangeAsync`, `CompleteExchangeAsync`; `FavourService.CreateFavourDraftAsync`, `CompleteFavourAsync`), which are `async Task<...>` with `CancellationToken` propagation all the way up through their controllers.

### `AuthService : IAuthService` (`DataManager db, IConfiguration configuration`)
- `UserResponse? CreateAccount(string username, string email, string password)` — Rejects blank password and duplicate email; hashes via `PasswordHasher<User>` using actual `user`; starts with `FavourPoints = 0`, `ReputationScore = 0`.
- `TokenResponse? Authenticate(string email, string password)` — Issues UTC JWT (`Jwt:ExpireDays`, default `1` day) and 7-day UTC refresh token.
- `TokenResponse? RefreshToken(string email, string refreshToken)` — Validates token expiry in UTC, rotates both access & refresh tokens, updates `user.UpdatedAt`.

### `CategoryService : ICategoryService` (`DataManager db`)
- `GetCategories(string? query = null)`, `GetCategoryById(int id)`, `GetCategoryByName(string name)`
- `CreateCategory(string Name, string Description)` / `UpdateCategory(int id, string? Name = null, string? Description = null)` — Blocks case-insensitive duplicate category names.
- `DeleteCategory(int id)` — Blocks deletion if any skill in the category is referenced by an `Exchange` or `Favour`; otherwise cascades removal of unreferenced skills in that category.

### `SkillService : ISkillService` (`DataManager db`)
- `GetSkills(string? query = null, string? category = null, float? minProficiency = null, float? maxProficiency = null, ListingType? listingType = ListingType.Offered, string? userEmail = null)` — Filters by `ListingType` only when `listingType.HasValue` (`null` returns both `Offered` and `Wanted`).
- `GetSkillById(int id)`, `GetUsersBySkill(List<string> skillNames, MatchMode matchMode = MatchMode.All, ListingType listingType = ListingType.Offered)` (groups by `UserId`).
- `CreateSkill(...)` / `UpdateSkill(...)` / `DeleteSkill(int id, int userId)` — Enforces owner check on update/delete, updates `Skill.CategoryId` & `UpdatedAt`, keeps `Category.SkillCount` synchronized, and blocks deletion if referenced by any `Exchange` or `Favour`.

### `AiService : IAiService` (`backend/AI/AiService.cs`, Singleton)
- `SendRequestAsync(AiRequest request, string? retryReminder = null, CancellationToken cancellationToken = default)` → Resolves prompt from `AiPrompts` by `request.GetType().Name`, attaches Base64 image blocks when present, invokes `AnthropicClient.Messages.Create`, separates `ThinkingBlock` / `<think>` text from JSON, and returns `AiApiResponse` (`ParseContent<T>()`).
- `EvaluateExchangeAsync(...)` → Evaluates exchange items (`5–50` pts/item) + description bonuses (`0–20` pts/side); retries once on malformed JSON; falls back to `10` pts/item + `5` bonus pts if AI is unavailable.
- `EvaluateFavourAsync(...)` → Evaluates favour items (`5–50` pts/item) + description bonus (`0–20` pts); retries once on malformed JSON; falls back to `10` pts/item + `5` bonus pts if AI is unavailable.
- `EvaluateProofAsync(...)` → Encodes uploaded proof images to Base64 in memory and scores completion (`0.0–100.0`, `>= 50.0` passes); retries once on malformed JSON; **fails closed** (throws `InvalidOperationException` → HTTP `400`) on AI errors so unverified proof never auto-passes.

### `ExchangeService : IExchangeService` (`DataManager db, IAiService ai`)
- **Methods:** `GetUserExchanges`, `GetExchangeById`, `CreateExchangeAsync`, `CounterExchangeAsync`, `AcceptExchange`, `RejectExchange`, `CancelExchange`, `CompleteExchangeItem`, `UncompleteExchangeItem`, `CompleteExchangeAsync`, `VerifyExchangeCompletion`, `RefuteExchangeCompletion`.
- **Workflow & Rules:**
  - `CreateExchangeAsync` / `CounterExchangeAsync`: Validates non-empty title/items and that every `SkillId` belongs to its provider; assigns points via `await ai.EvaluateExchangeAsync(...)`; re-checks parent status after `await` on counter; numbers items sequentially across both lists (`1..M`, `M+1..M+N`). Counter swaps roles and sets parent to `Countered`.
  - `AcceptExchange` / `RejectExchange`: Offeree only when `Offered`.
  - `CancelExchange`: Offeror only when `Offered`.
  - `CompleteExchangeItem` / `UncompleteExchangeItem`: Provider toggles `IsCompleted` while `Accepted` (or `Refuted` if caller's side is not currently submitted).
  - `CompleteExchangeAsync` (Submit Proof): Requires all caller's items completed + at least 1 valid proof image (external links and PDFs are currently rejected). File constraints (in-memory only): 1–5 files, `> 0` and `<= 10 MB`, `image/jpeg | image/png | image/webp` with magic-byte signature verification. Calls `await ai.EvaluateProofAsync(...)`; **scores `< 50.0` are rejected without saving**; re-checks status & side completion after `await`. When both `IsOfferedCompleted && IsRequestedCompleted` become `true`, status moves to `PendingVerification`.
  - `RefuteExchangeCompletion`: In `PendingVerification`, resets **only** the other party's completion & caller's ok flag, records refute reason, and moves to `Refuted`.
  - `VerifyExchangeCompletion`: In `PendingVerification`, Offeror sets `OfferorsOk = true` (verifying Offeree), Offeree sets `OffereesOk = true` (verifying Offeror). When both are `true`, status becomes `Completed` and payouts settle:
    - `offerorEarned = Round(TotalOfferedPoints * (OfferorCompletionScore / 100.0), AwayFromZero)`
    - `offereeEarned = Round(TotalRequestedPoints * (OffereeCompletionScore / 100.0), AwayFromZero)`
    - Both `ReputationScore` AND `FavourPoints` are incremented by each user's respective earned amount.

### `FavourService : IFavourService` (`DataManager db, IAiService ai`)
- **Methods:** `GetUserFavours`, `GetFavourById`, `CreateFavourDraftAsync`, `UpdateFavourDraft`, `SubmitFavour`, `CancelFavour`, `AcceptFavour`, `RejectFavour`, `CompleteFavourItem`, `UncompleteFavourItem`, `CompleteFavourAsync`, `VerifyFavourCompletion`, `RefuteFavourCompletion`.
- **Workflow, Escrow & Multipliers:**
  - `CreateFavourDraftAsync`: Validates provider skill ownership, runs `await ai.EvaluateFavourAsync(...)`, creates `Draft` (`ExtraBonusPoints = 0`, no wallet deduction yet).
  - `UpdateFavourDraft`: Requester only in `Draft`. Enforces `0 <= ExtraBonusPoints <= min(BaseAiPoints * 2, 100)`.
  - `SubmitFavour`: Requester only in `Draft`. Requires `requester.FavourPoints >= TotalFavourPoints`; **escrows immediately** (`requester.FavourPoints -= TotalFavourPoints`) and moves to `Requested`.
  - `CancelFavour`: Requester only — `Draft` → `Canceled` (no refund); `Requested` → `Canceled` + full escrow refund.
  - `AcceptFavour` (`Requested` → `Accepted`) / `RejectFavour` (`Requested` → `Rejected` + full escrow refund): Provider only.
  - `CompleteFavourItem` / `UncompleteFavourItem` / `CompleteFavourAsync`: Provider completes all items and submits proof (same in-memory validation, `await ai.EvaluateProofAsync(...)` `>= 50%` gate, and post-`await` state re-check) → `PendingVerification`.
  - `RefuteFavourCompletion`: Requester in `PendingVerification` → resets `IsProviderCompleted = false`, records `RefuteReason`, sets `Refuted`.
  - `VerifyFavourCompletion`: Requester in `PendingVerification` → checks **Anti-Farming Pair Cap**:
    - `MaxBoostedFavoursPerPairIn30Days = 2` completed non-capped favours between the same unordered user pair `{A, B}` within the last 30 days.
    - `effective = TotalFavourPoints * (CompletionScore / 100.0)`
    - **Uncapped (`!AntiFarmingCapped`):** Provider receives `Round(effective * 1.5, AwayFromZero)` `FavourPoints` and `Round(effective * 2.0, AwayFromZero)` `ReputationScore`.
    - **Capped (`AntiFarmingCapped == true`):** Multipliers drop to `1.0x` for both `FavourPoints` and `ReputationScore`.

### `ReviewService : IReviewService` (`DataManager db`)
- `CreateReview(int reviewerId, ReviewTargetType targetType, int targetId, float rating, string comment)` — Requires completed Exchange/Favour, participant check, automatic `revieweeId`, max 1 review per `(reviewerId, targetType, targetId)`, and recalculates `reviewee.Rating` (2-decimal average) & `reviewee.RatingCount`.
- `GetReviewsForUser(int userId)` & `GetReviewsForTarget(ReviewTargetType targetType, int targetId)` — Ordered newest first (`CreatedAt` desc).

### `UserService : IUserService` (`DataManager db`)
- `GetMyProfile(int userId)` / `UpdateMyProfile(int userId, string? username, string? bio)` — Updates trimmed `Username` (1–50 chars) and/or `Bio` (0–500 chars).
- `GetPublicProfile(int userId)` — Returns public profile, offered/wanted skills (with email sanitized), reviews, and verified portfolio. Never exposes `Email`, `PasswordHash`, `RefreshToken`, or `FavourPoints`.
- `GetUserPortfolio(int userId)` — Combines completed Exchanges (both sides) and completed Favours (as Provider), sorted by `CompletedAt` desc.
- `GetLeaderboard(string? category = null, int limit = 20)` — Clamps `limit` to `1..100`, optional case-insensitive category filter on `Offered` skills, ordered by `ReputationScore` desc → `Rating` desc → `RatingCount` desc → `Id` asc.

---

## 4. Complete Endpoints Reference

### 4.1 AuthController (`/api/Auth`)
| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/Auth/register` | Public | JSON `RegisterRequest`: `{ username, email, password }` | `UserResponse` `{ id, username, email }` | `400` |
| `POST` | `/api/Auth/login` | Public | JSON `LoginRequest`: `{ email, password }` | `TokenResponse` `{ email, accessToken, refreshToken }` | `400`, `401` |
| `POST` | `/api/Auth/refresh` | Public | JSON `RefreshTokenRequest`: `{ email, refreshToken }` | `TokenResponse` `{ email, accessToken, refreshToken }` | `400`, `401` |
| `GET` | `/api/Auth/authorized` | `[Authorize]` | — | `string` (caller claims summary) | `401` |
| `GET` | `/api/Auth/admin` | `[Authorize(Roles="Admin")]` | — | `string` (`"You are an admin"`) | `401`, `403` |

### 4.2 CategoryController (`/api/Category`)
| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/Category` | Public | Query: `query?` | `CategoryResponse[]` `{ id, name, description, skillCount }` | `404` |
| `GET` | `/api/Category/{IdOrName}` | Public | Route: `IdOrName` (int ID or string name) | `CategoryResponse` | `404` |
| `POST` | `/api/Category` | `[Authorize(Roles="Admin")]` | JSON `CategoryCreateRequest`: `{ name, description }` | `CategoryResponse` | `400`, `401`, `403` |
| `PUT` | `/api/Category/{id}` | `[Authorize(Roles="Admin")]` | Route: `id`; JSON `CategoryCreateRequest` | `CategoryResponse` | `400`, `401`, `403`, `404` |
| `DELETE` | `/api/Category/{id}` | `[Authorize(Roles="Admin")]` | Route: `id` | `null` | `400`, `401`, `403`, `404` |

### 4.3 SkillController (`/api/Skill`)
| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/Skill` | Public | Query: `query?` | `SkillResponse[]` (defaults to `Offered`) | `404` |
| `POST` | `/api/Skill` | Public | Query: `query?`; JSON `SkillRequest?`: `{ categoryName, minimumProficiency, maximumProficiency, listingType, userEmail }` | `SkillResponse[]` | `404` |
| `GET` | `/api/Skill/{id}` | Public | Route: `id` | `SkillResponse` `{ id, name, description, category, proficiencyLevel, listingType, userId, username, user, createdAt }` | `404` |
| `POST` | `/api/Skill/create` | `[Authorize]` | JSON `SkillCreateRequest`: `{ name, description, proficiencyLevel, categoryName, listingType }` | `SkillResponse` | `400`, `401` |
| `POST` | `/api/Skill/users-by-skill` | Public | Query: `skillNames[]`, `matchMode` (`Any`/`All`), `listingType` (`Offered`/`Wanted`) | `UserNameResponse[]` `{ id, username }` | `400`, `404` |
| `PUT` | `/api/Skill/{id}` | `[Authorize]` | Route: `id`; JSON `SkillCreateRequest` | `SkillResponse` | `400`, `401`, `403`, `404` |
| `DELETE` | `/api/Skill/{id}` | `[Authorize]` | Route: `id` | `null` | `400`, `401`, `403`, `404` |

### 4.4 ExchangeController (`/api/Exchange`)
All endpoints require `[Authorize]`. `ExchangeItemResponse` hides per-item `Points`; totals are returned on `ExchangeResponse`.

| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/Exchange` | `[Authorize]` | — | `ExchangeResponse[]` | `401` |
| `GET` | `/api/Exchange/{exchangeId}` | `[Authorize]` | Route: `exchangeId` | `ExchangeResponse` | `401`, `404` |
| `POST` | `/api/Exchange/create` | `[Authorize]` | JSON `CreateExchangeRequest`: `{ title, offerorId, offereeId, offeredItems[], requestedItems[], offerorDescription, offereeDescription }` | `ExchangeResponse` | `400`, `401`, `403` |
| `POST` | `/api/Exchange/{exchangeId}/counter` | `[Authorize]` | Route: `exchangeId`; JSON `CounterExchangeRequest`: `{ parentExchangeId, title, offeredItems[], requestedItems[], offerorDescription, offereeDescription }` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/accept` | `[Authorize]` | Route: `exchangeId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/reject` | `[Authorize]` | Route: `exchangeId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/cancel` | `[Authorize]` | Route: `exchangeId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/items/{exchangeItemId}/complete` | `[Authorize]` | Route: `exchangeId`, `exchangeItemId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/items/{exchangeItemId}/uncomplete` | `[Authorize]` | Route: `exchangeId`, `exchangeItemId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/complete` | `[Authorize]` | `multipart/form-data` `CompleteExchangeRequest`: `files[]` (1–5 images), `note?` (`links[]` rejected) | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/verify` | `[Authorize]` | Route: `exchangeId` | `ExchangeResponse` | `400`, `401`, `404` |
| `POST` | `/api/Exchange/{exchangeId}/refute` | `[Authorize]` | Route: `exchangeId`; JSON `RefuteRequest?`: `{ reason? }` | `ExchangeResponse` | `400`, `401`, `404` |

### 4.5 FavourController (`/api/Favour`)
All endpoints require `[Authorize]`. `FavourResponse` includes `baseAiPoints`, `extraBonusPoints`, `totalFavourPoints`, `providerDisplayFavourPoints`, `providerDisplayReputationPoints`, `antiFarmingCapped`, proof/refute fields, and awarded totals.

| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/Favour` | `[Authorize]` | — | `FavourResponse[]` | `401` |
| `GET` | `/api/Favour/{favourId}` | `[Authorize]` | Route: `favourId` | `FavourResponse` | `401`, `404` |
| `POST` | `/api/Favour/create` | `[Authorize]` | JSON `CreateFavourDraftRequest`: `{ providerId, title, description, requestedItems[] }` | `FavourResponse` (`Draft`) | `400`, `401` |
| `PUT` | `/api/Favour/{favourId}/draft` | `[Authorize]` | Route: `favourId`; JSON `UpdateFavourDraftRequest`: `{ extraBonusPoints?, title?, description? }` | `FavourResponse` (`Draft`) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/submit` | `[Authorize]` | Route: `favourId` | `FavourResponse` (`Requested`, escrowed) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/cancel` | `[Authorize]` | Route: `favourId` | `FavourResponse` (`Canceled`) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/accept` | `[Authorize]` | Route: `favourId` | `FavourResponse` (`Accepted`) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/reject` | `[Authorize]` | Route: `favourId` | `FavourResponse` (`Rejected`, refunded) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/items/{itemId}/complete` | `[Authorize]` | Route: `favourId`, `itemId` | `FavourResponse` | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/items/{itemId}/uncomplete` | `[Authorize]` | Route: `favourId`, `itemId` | `FavourResponse` | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/complete` | `[Authorize]` | `multipart/form-data` `CompleteFavourRequest`: `files[]` (1–5 images), `note?` (`links[]` rejected) | `FavourResponse` (`PendingVerification`) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/verify` | `[Authorize]` | Route: `favourId` | `FavourResponse` (`Completed`, paid out) | `400`, `401`, `404` |
| `POST` | `/api/Favour/{favourId}/refute` | `[Authorize]` | Route: `favourId`; JSON `RefuteRequest?`: `{ reason? }` | `FavourResponse` (`Refuted`) | `400`, `401`, `404` |

### 4.6 ReviewController (`/api/Review`)
| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/Review` | `[Authorize]` | JSON `CreateReviewRequest`: `{ targetType ("Exchange"|"Favour"), targetId, rating (1.0-5.0), comment }` | `ReviewResponse` | `400`, `401`, `403` |
| `GET` | `/api/Review/user/{userId}` | Public | Route: `userId` (`int`) | `ReviewResponse[]` | `404` |
| `GET` | `/api/Review/exchange/{exchangeId}` | Public | Route: `exchangeId` (`int`) | `ReviewResponse[]` | `400`, `404` |
| `GET` | `/api/Review/favour/{favourId}` | Public | Route: `favourId` (`int`) | `ReviewResponse[]` | `400`, `404` |

### 4.7 UserController (`/api/User`)
| Method | Route | Auth | Request Schema | Success Data (`SuccessResponse<T>`) | Error Statuses |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/User/me` | `[Authorize]` | — | `MyProfileResponse` (includes `email`, `favourPoints`, `isAdmin`, skills, reviews, portfolio) | `401`, `404` |
| `PUT` | `/api/User/me` | `[Authorize]` | JSON `UpdateProfileRequest`: `{ username?, bio? }` | `MyProfileResponse` | `400`, `401`, `404` |
| `GET` | `/api/User/{userId}` | Public | Route: `userId` (`int`) | `PublicUserProfileResponse` (sanitized; omits `email` & `favourPoints`) | `404` |
| `GET` | `/api/User/{userId}/portfolio` | Public | Route: `userId` (`int`) | `PortfolioItemResponse[]` | `404` |
| `GET` | `/api/User/leaderboard` | Public | Query: `category?`, `limit` (default `20`, clamped `1..100`) | `LeaderboardEntryResponse[]` | — |

---

## 5. Next Steps Hook Guide

### AI Configuration (`backend/AI/`)
Configure `AISettings:apiKey` (via `dotnet user-secrets` or environment variables) alongside `AISettings:baseUrl`, `AISettings:modelName`, `AISettings:timeout` (default `60000` ms), and `AISettings:maxTokens` (default `4096`). `AiService` normalizes trailing `/v1` on `baseUrl` automatically and handles both Anthropic native `ThinkingBlock`s and inline `<think>...</think>` tags without sending an explicit `thinking` request parameter.

### Hooking Up Email Notifications Later (`IEmailService`)
`IEmailService` is already registered in `Program.cs`. Suggested injection points when email work resumes:
- `AuthService.CreateAccount`: Send welcome email (`Email/Templates/welcome.cshtml`).
- `ExchangeService` (`CreateExchange`, `CounterExchange`, `AcceptExchange`, `VerifyExchangeCompletion`, `RefuteExchangeCompletion`) and `FavourService` (`SubmitFavour`, `AcceptFavour`, `RejectFavour`, `VerifyFavourCompletion`, `RefuteFavourCompletion`): Trigger lifecycle notification emails.
