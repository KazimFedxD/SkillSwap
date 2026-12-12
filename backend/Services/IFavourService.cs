using SkillSwap.DTOs;

namespace SkillSwap.Services;

public interface IFavourService
{
    IEnumerable<FavourResponse> GetUserFavours(int userId);
    FavourResponse GetFavourById(int favourId, int userId);
    Task<FavourResponse> CreateFavourDraftAsync(int requesterId, int providerId, string title, string description, List<ExchangeItemRequest> requestedItems, CancellationToken cancellationToken = default);
    FavourResponse UpdateFavourDraft(int favourId, int userId, int? extraBonusPoints, string? title, string? description);
    Task<FavourResponse> SubmitFavourAsync(int favourId, int userId, CancellationToken cancellationToken = default);
    Task<FavourResponse> CancelFavourAsync(int favourId, int userId, CancellationToken cancellationToken = default);
    Task<FavourResponse> AcceptFavourAsync(int favourId, int userId, CancellationToken cancellationToken = default);
    Task<FavourResponse> RejectFavourAsync(int favourId, int userId, CancellationToken cancellationToken = default);
    FavourResponse CompleteFavourItem(int favourId, int itemId, int userId);
    FavourResponse UncompleteFavourItem(int favourId, int itemId, int userId);
    Task<FavourResponse> CompleteFavourAsync(int favourId, int userId, List<IFormFile>? files, List<string>? links, string? note, CancellationToken cancellationToken = default);
    Task<FavourResponse> VerifyFavourCompletionAsync(int favourId, int userId, CancellationToken cancellationToken = default);
    Task<FavourResponse> RefuteFavourCompletionAsync(int favourId, int userId, string? reason, CancellationToken cancellationToken = default);
}
