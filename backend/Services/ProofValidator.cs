namespace SkillSwap.Services;

internal static class ProofValidator
{
    private const int MaxFileCount = 5;
    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf"
    };

    public static List<string> ValidateAndNormalize(List<IFormFile>? files, List<string>? links)
    {
        List<string> cleanLinks = (links ?? [])
            .Where(l => !string.IsNullOrWhiteSpace(l))
            .Select(l => l.Trim())
            .ToList();

        bool hasFiles = files != null && files.Count > 0;
        if (!hasFiles && cleanLinks.Count == 0)
            throw new ArgumentException("At least one proof file or link must be provided.");

        if (hasFiles)
        {
            if (files!.Count > MaxFileCount)
                throw new ArgumentException($"A maximum of {MaxFileCount} proof files can be uploaded.");

            foreach (var file in files)
            {
                if (file.Length <= 0)
                    throw new ArgumentException($"File '{file.FileName}' is empty.");
                if (file.Length > MaxFileSizeBytes)
                    throw new ArgumentException($"File '{file.FileName}' exceeds the 10 MB size limit.");
                if (string.IsNullOrWhiteSpace(file.ContentType) || !AllowedMimeTypes.Contains(file.ContentType))
                    throw new ArgumentException($"File '{file.FileName}' has unsupported content type '{file.ContentType}'. Allowed types: image/jpeg, image/png, image/webp, application/pdf.");
            }
        }

        return cleanLinks;
    }
}
