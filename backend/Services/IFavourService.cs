using SkillSwap.DTOs;

namespace SkillSwap.Services;

public interface IFavourService
{
    IEnumerable<FavourResponse> GetUserFavours(int userId);
    FavourResponse GetFavourById(int favourId, int userId);
    Task<FavourResponse> CreateFavourDraftAsync(int requesterId, int providerId, string title, string description, List<ExchangeItemRequest> requestedItems, CancellationToken cancellationToken = default);
    FavourResponse UpdateFavourDraft(int favourId, int userId, int? extraBonusPoints, string? title, string? description);
    FavourResponse SubmitFavour(int favourId, int userId);
    FavourResponse CancelFavour(int favourId, int userId);
    FavourResponse AcceptFavour(int favourId, int userId);
    FavourResponse RejectFavour(int favourId, int userId);
    FavourResponse CompleteFavourItem(int favourId, int itemId, int userId);
    FavourResponse UncompleteFavourItem(int favourId, int itemId, int userId);
    Task<FavourResponse> CompleteFavourAsync(int favourId, int userId, List<IFormFile>? files, List<string>? links, string? note, CancellationToken cancellationToken = default);
    FavourResponse VerifyFavourCompletion(int favourId, int userId);
    FavourResponse RefuteFavourCompletion(int favourId, int userId, string? reason);
}
