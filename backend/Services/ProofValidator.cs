using SkillSwap.AI;
namespace SkillSwap.Services;


internal static class ProofValidator
{
    private const int MaxFileCount = 5;
    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp"
    };

    public static List<string> ValidateAndNormalize(List<IFormFile>? files, List<string>? links)
    {
        bool hasLinks = links != null && links.Any(l => !string.IsNullOrWhiteSpace(l));
        if (hasLinks)
            throw new ArgumentException("External proof links are not supported right now. Please upload image files only (JPG, PNG, or WebP).");

        if (files == null || files.Count == 0)
            throw new ArgumentException("At least one proof image (JPG, PNG, or WebP) must be uploaded.");

        if (files.Count > MaxFileCount)
            throw new ArgumentException($"A maximum of {MaxFileCount} proof images can be uploaded.");

        foreach (var file in files)
        {
            if (file.Length <= 0)
                throw new ArgumentException($"File '{file.FileName}' is empty.");
            if (file.Length > MaxFileSizeBytes)
                throw new ArgumentException($"File '{file.FileName}' exceeds the 10 MB size limit.");
            if (string.IsNullOrWhiteSpace(file.ContentType) || !AllowedMimeTypes.Contains(file.ContentType))
                throw new ArgumentException($"File '{file.FileName}' has unsupported content type '{file.ContentType}'. Only image files are supported right now (JPG, PNG, WebP).");
            if (!MatchesImageSignature(file))
                throw new ArgumentException($"File '{file.FileName}' does not appear to be a valid JPG, PNG, or WebP image.");
        }

        return new List<string>();
    }

    /// <summary>
    /// Verifies the file header bytes match the declared image MIME type so non-image files cannot pass via Content-Type spoofing.
    /// </summary>
    private static bool MatchesImageSignature(IFormFile file)
    {
        Span<byte> header = stackalloc byte[12];
        using Stream stream = file.OpenReadStream();
        int bytesRead = stream.ReadAtLeast(header, header.Length, throwOnEndOfStream: false);

        if (file.ContentType.Equals("image/jpeg", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;

        if (file.ContentType.Equals("image/png", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 8
                && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47
                && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A;

        if (file.ContentType.Equals("image/webp", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 12
                && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
                && header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50;

        return false;
    }
}
