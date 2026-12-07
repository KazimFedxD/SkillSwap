# Remaining Notes (WIP Exchange Feature & Sync Refactor)

This commit captures work-in-progress backend changes so development can continue on another machine.

## Current Status
- **Completed / Included in this commit:**
  - Refactored `AuthController`, `CategoryController`, `SkillController`, and their service interfaces/implementations (`IAuthService`, `AuthService`, `ICategoryService`, `CategoryService`, `ISkillService`, `SkillService`) from `async Task<...>` to synchronous methods to match `DataManager`.
  - Updated `DataManager`, `DataSet`, `Skill`, and `Exchange` models.
  - Added initial `Exchange` API scaffolding:
    - `backend/Controllers/ExchangeController.cs`
    - `backend/DTOs/ExchangeDTO.cs`
    - `backend/Services/ExchangeService.cs`
    - `backend/Services/IExchageService.cs`

- **Build Status:** `dotnet build` in `backend/` currently **fails** (1 error, 1 warning).

## Remaining / Incomplete Items
1. **Fix `Status.Cancelled` compile error** (`backend/Services/ExchangeService.cs:30`):
   - `SkillSwap.Models.Status` defines `Canceled` (one `l`), not `Cancelled`. Line 30 uses `Status.Cancelled` while line 38 uses `Status.Canceled`.
2. **Implement `CompleteExchange`** (`backend/Services/ExchangeService.cs:45-48`):
   - Currently throws `NotImplementedException()`.
3. **Register `IExchangeService` in DI** (`backend/Program.cs`):
   - `ExchangeService` / `IExchangeService` is not yet registered in `Program.cs`.
4. **Fix filename typo**:
   - Rename `backend/Services/IExchageService.cs` -> `IExchangeService.cs`.
5. **Fix route & error handling in `ExchangeController`** (`backend/Controllers/ExchangeController.cs`):
   - Line 40 has `[HttpPost("/create")]` (leading `/` overrides `[Route("api/[controller]")]`); likely should be `[HttpPost("create")]` or `[HttpPost]`.
   - `CounterExchange`, `AcceptExchange`, `RejectExchange`, `CompleteExchange`, and `CancelExchange` only catch `UnauthorizedAccessException`—`InvalidOperationException` from `ExchangeService` (e.g., invalid status transitions or `.First(...)` when not found) is unhandled.
6. **Check `ExchangeItem` hydration & DTO typos**:
   - `CreateExchangeRequest` and `CounterExchangeRequest` in `backend/DTOs/ExchangeDTO.cs` have `OferrorDescription` (typo for `OfferorDescription`).
   - `ExchangeService.CreateExchange` and `Exchange.CounterExchange` instantiate `Exchange` / `ExchangeItem` without populating navigation properties (`Offeror`, `Offeree`, `Skill`, `Provider`) or `ProviderId`/`Points`, while `ExchangeResponse` / `ExchangeItemResponse` dereference `exchange.Offeror.Email`, `exchange.Offeree.Email`, `item.Skill.Name`, and `item.Provider.Email`.
7. **Verification & Frontend**:
   - Run `dotnet build` and test Exchange endpoints once the above are resolved.
   - Frontend integration for Exchanges has not been started.
