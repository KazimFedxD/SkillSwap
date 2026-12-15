using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Anthropic;
using Anthropic.Models.Messages;
using Microsoft.Extensions.Options;
using SkillSwap.AI.DTOs;
using SkillSwap.Models;

namespace SkillSwap.AI;

public partial class AiService : IAiService, IDisposable
{
    private const int DefaultFallbackItemPoints = 10;
    private const int DefaultFallbackBonusPoints = 5;
    private const int MinItemPoints = 5;
    private const int MaxItemPoints = 50;
    private const int MinBonusPoints = 0;
    private const int MaxBonusPoints = 20;

    private static readonly JsonSerializerOptions RequestJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true
    };

    private static readonly JsonDocumentOptions LenientJsonDocOptions = new()
    {
        AllowTrailingCommas = true
    };

    private readonly AISettings _settings;
    private readonly ILogger<AiService> _logger;
    private readonly Lazy<AnthropicClient> _client;

    public AiService(IOptions<AISettings> settings, ILogger<AiService> logger)
    {
        _settings = settings.Value;
        _logger = logger;
        _client = new Lazy<AnthropicClient>(CreateClient, LazyThreadSafetyMode.ExecutionAndPublication);
    }

    /// <summary>
    /// Dispatches any typed AiRequest DTO to its matching prompt (by DTO class name),
    /// invokes the Anthropic Messages API, separates thinking output from text,
    /// and returns an AiApiResponse ready for typed JSON parsing via ParseContent&lt;T&gt;().
    /// </summary>
    public async Task<AiApiResponse> SendRequestAsync(
        AiRequest request,
        string? retryReminder = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        string requestType = request.GetType().Name;
        string systemPrompt = AiPrompts.GetPrompt(request);
        string serializedRequest = JsonSerializer.Serialize(request, request.GetType(), RequestJsonOptions);

        string userText = string.IsNullOrWhiteSpace(retryReminder)
            ? $"Input payload ({requestType}):\n{serializedRequest}"
            : $"Input payload ({requestType}):\n{serializedRequest}\n\nIMPORTANT: {retryReminder}";

        List<ContentBlockParam> contentBlocks = [new TextBlockParam { Text = userText }];

        foreach (AiImageAttachment image in request.GetImages())
        {
            contentBlocks.Add(new ImageBlockParam
            {
                Source = new Base64ImageSource
                {
                    Data = image.Base64Data,
                    MediaType = NormalizeMediaType(image.MediaType)
                }
            });
        }

        long maxTokens = _settings.maxTokens > 0 ? _settings.maxTokens : 4096;
        MessageCreateParams parameters = new()
        {
            Model = _settings.modelName.Trim(),
            MaxTokens = maxTokens,
            System = systemPrompt,
            Messages = [new UserMessageParam { Content = contentBlocks }]
        };

        Message message = await _client.Value.Messages.Create(parameters, cancellationToken);
        AiApiResponse apiResponse = BuildApiResponse(requestType, message);

        _logger.LogDebug(
            "AI request '{RequestType}' completed via model '{Model}' (stop={StopReason}, in={InputTokens}, out={OutputTokens}, thinkingChars={ThinkingLen}, jsonChars={JsonLen}).",
            requestType,
            apiResponse.Model,
            apiResponse.StopReason,
            apiResponse.InputTokens,
            apiResponse.OutputTokens,
            apiResponse.Thinking.Length,
            apiResponse.JsonContent.Length);

        return apiResponse;
    }

    public async Task<AiExchangeValuationResult> EvaluateExchangeAsync(
        string title,
        string offerorDescription,
        List<ExchangeItem> offeredItems,
        string offereeDescription,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default)
    {
        List<ExchangeItem> safeOffered = offeredItems ?? new List<ExchangeItem>();
        List<ExchangeItem> safeRequested = requestedItems ?? new List<ExchangeItem>();

        ExchangeValuationRequest request = new()
        {
            Title = title?.Trim() ?? string.Empty,
            OfferorDescription = offerorDescription?.Trim() ?? string.Empty,
            OfferedItems = safeOffered.Select((item, idx) => AiDeliverableItem.FromExchangeItem(item, idx + 1)).ToList(),
            OffereeDescription = offereeDescription?.Trim() ?? string.Empty,
            RequestedItems = safeRequested.Select((item, idx) => AiDeliverableItem.FromExchangeItem(item, idx + 1)).ToList()
        };

        try
        {
            AiExchangeValuationResult parsed = await SendAndParseWithRetryAsync<AiExchangeValuationResult>(request, cancellationToken);
            return NormalizeExchangeValuation(parsed, safeOffered.Count, safeRequested.Count);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI exchange valuation failed for '{Title}'. Falling back to default valuation.", title);
            return new AiExchangeValuationResult
            {
                OfferedItemPoints = Enumerable.Repeat(DefaultFallbackItemPoints, safeOffered.Count).ToList(),
                RequestedItemPoints = Enumerable.Repeat(DefaultFallbackItemPoints, safeRequested.Count).ToList(),
                OfferorBonusPoints = DefaultFallbackBonusPoints,
                OffereeBonusPoints = DefaultFallbackBonusPoints,
                Note = "Fallback valuation applied because AI valuation was temporarily unavailable."
            };
        }
    }

    public async Task<AiFavourValuationResult> EvaluateFavourAsync(
        string title,
        string description,
        List<ExchangeItem> requestedItems,
        CancellationToken cancellationToken = default)
    {
        List<ExchangeItem> safeRequested = requestedItems ?? new List<ExchangeItem>();

        FavourValuationRequest request = new()
        {
            Title = title?.Trim() ?? string.Empty,
            Description = description?.Trim() ?? string.Empty,
            RequestedItems = safeRequested.Select((item, idx) => AiDeliverableItem.FromExchangeItem(item, idx + 1)).ToList()
        };

        try
        {
            AiFavourValuationResult parsed = await SendAndParseWithRetryAsync<AiFavourValuationResult>(request, cancellationToken);
            return NormalizeFavourValuation(parsed, safeRequested.Count);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI favour valuation failed for '{Title}'. Falling back to default valuation.", title);
            return new AiFavourValuationResult
            {
                RequestedItemPoints = Enumerable.Repeat(DefaultFallbackItemPoints, safeRequested.Count).ToList(),
                BonusPoints = DefaultFallbackBonusPoints,
                Note = "Fallback valuation applied because AI valuation was temporarily unavailable."
            };
        }
    }

    public async Task<AiProofEvaluationResult> EvaluateProofAsync(
        string taskDescription,
        List<ExchangeItem> items,
        List<IFormFile>? files,
        List<string>? links,
        string? note,
        CancellationToken cancellationToken = default)
    {
        if (files == null || files.Count == 0)
            throw new InvalidOperationException("At least one proof image must be provided for AI evaluation.");

        List<AiImageAttachment> images = new(files.Count);
        foreach (IFormFile file in files)
        {
            using MemoryStream ms = new();
            await using Stream stream = file.OpenReadStream();
            await stream.CopyToAsync(ms, cancellationToken);

            images.Add(new AiImageAttachment
            {
                FileName = file.FileName,
                MediaType = NormalizeMediaType(file.ContentType),
                Base64Data = Convert.ToBase64String(ms.ToArray())
            });
        }

        List<ExchangeItem> safeItems = items ?? new List<ExchangeItem>();
        ProofEvaluationRequest request = new()
        {
            TaskDescription = taskDescription?.Trim() ?? string.Empty,
            Deliverables = safeItems.Select((item, idx) => AiDeliverableItem.FromExchangeItem(item, idx + 1)).ToList(),
            DeliveryNote = note?.Trim() ?? string.Empty,
            Images = images
        };

        try
        {
            AiProofEvaluationResult parsed = await SendAndParseWithRetryAsync<AiProofEvaluationResult>(request, cancellationToken);
            return NormalizeProofEvaluation(parsed);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI proof evaluation failed. Rejecting proof submission (fail-closed).");
            throw new InvalidOperationException("AI proof evaluation failed due to a service error. Please try submitting your proof again in a moment.", ex);
        }
    }

    private async Task<T> SendAndParseWithRetryAsync<T>(AiRequest request, CancellationToken cancellationToken)
        where T : class
    {
        AiApiResponse firstResponse = await SendRequestAsync(request, retryReminder: null, cancellationToken);
        try
        {
            return firstResponse.ParseContent<T>();
        }
        catch (JsonException firstEx)
        {
            _logger.LogWarning(
                firstEx,
                "Failed to parse JSON from AI response for '{RequestType}' on attempt 1 (stop={StopReason}). Retrying once.",
                firstResponse.RequestType,
                firstResponse.StopReason);

            AiApiResponse retryResponse = await SendRequestAsync(
                request,
                retryReminder: "Your previous response was not valid JSON. Return ONLY a single valid JSON object matching the required schema with no markdown fences or extra text.",
                cancellationToken);

            return retryResponse.ParseContent<T>();
        }
    }

    private AnthropicClient CreateClient()
    {
        if (string.IsNullOrWhiteSpace(_settings.apiKey))
            throw new InvalidOperationException("AISettings:apiKey is not configured.");
        if (string.IsNullOrWhiteSpace(_settings.modelName))
            throw new InvalidOperationException("AISettings:modelName is not configured.");

        string baseUrl = NormalizeBaseUrl(_settings.baseUrl);
        int timeoutMs = _settings.timeout > 0 ? _settings.timeout : 60000;

        return new AnthropicClient
        {
            ApiKey = _settings.apiKey.Trim(),
            BaseUrl = baseUrl,
            Timeout = TimeSpan.FromMilliseconds(timeoutMs)
        };
    }

    internal static string NormalizeBaseUrl(string? rawBaseUrl)
    {
        if (string.IsNullOrWhiteSpace(rawBaseUrl))
            return "https://api.anthropic.com";

        string trimmed = rawBaseUrl.Trim().TrimEnd('/');
        if (trimmed.EndsWith("/v1", StringComparison.OrdinalIgnoreCase))
            trimmed = trimmed[..^3];

        return trimmed;
    }

    private static string NormalizeMediaType(string? mediaType)
    {
        string normalized = (mediaType ?? string.Empty).Trim().ToLowerInvariant();
        return normalized switch
        {
            "image/jpg" => "image/jpeg",
            "image/jpeg" => "image/jpeg",
            "image/png" => "image/png",
            "image/webp" => "image/webp",
            _ => normalized
        };
    }

    private static AiApiResponse BuildApiResponse(string requestType, Message message)
    {
        StringBuilder thinkingBuilder = new();
        StringBuilder rawTextBuilder = new();

        if (message.Content != null)
        {
            foreach (ContentBlock block in message.Content)
            {
                if (block.TryPickThinking(out ThinkingBlock? thinkingBlock) && !string.IsNullOrWhiteSpace(thinkingBlock.Thinking))
                {
                    if (thinkingBuilder.Length > 0) thinkingBuilder.AppendLine();
                    thinkingBuilder.Append(thinkingBlock.Thinking.Trim());
                }
                else if (block.TryPickRedactedThinking(out _))
                {
                    // Intentionally ignored so redacted thinking blocks never affect JSON output.
                }
                else if (block.TryPickText(out TextBlock? textBlock) && !string.IsNullOrEmpty(textBlock.Text))
                {
                    if (rawTextBuilder.Length > 0) rawTextBuilder.AppendLine();
                    rawTextBuilder.Append(textBlock.Text);
                }
            }
        }

        string rawText = rawTextBuilder.ToString();
        (string inlineThinking, string cleanJson) = ExtractThinkingAndCleanJson(rawText);

        if (!string.IsNullOrWhiteSpace(inlineThinking))
        {
            if (thinkingBuilder.Length > 0) thinkingBuilder.AppendLine();
            thinkingBuilder.Append(inlineThinking);
        }

        return new AiApiResponse
        {
            RequestType = requestType,
            Model = message.Model.ToString() ?? string.Empty,
            StopReason = message.StopReason?.ToString(),
            Thinking = thinkingBuilder.ToString(),
            RawText = rawText,
            JsonContent = cleanJson,
            InputTokens = message.Usage?.InputTokens ?? 0,
            OutputTokens = message.Usage?.OutputTokens ?? 0
        };
    }

    /// <summary>
    /// Strips inline &lt;think&gt;...&lt;/think&gt; tags and markdown code fences, then extracts the
    /// balanced JSON object so model thinking never corrupts deserialization.
    /// </summary>
    internal static (string InlineThinking, string CleanJson) ExtractThinkingAndCleanJson(string rawText)
    {
        if (string.IsNullOrWhiteSpace(rawText))
            return (string.Empty, string.Empty);

        List<string> inlineThinkSegments = new();

        // 1. Extract and remove well-formed <think>...</think> blocks
        string withoutThink = ThinkTagRegex().Replace(rawText, match =>
        {
            string body = match.Groups[1].Value.Trim();
            if (!string.IsNullOrEmpty(body))
                inlineThinkSegments.Add(body);
            return string.Empty;
        });

        // 2. Handle stray closing </think> when a provider omitted the opening tag
        int strayCloseIdx = withoutThink.LastIndexOf("</think>", StringComparison.OrdinalIgnoreCase);
        if (strayCloseIdx >= 0)
        {
            string beforeClose = withoutThink[..strayCloseIdx].Trim();
            if (!string.IsNullOrEmpty(beforeClose))
                inlineThinkSegments.Add(beforeClose);
            withoutThink = withoutThink[(strayCloseIdx + "</think>".Length)..];
        }

        // 3. Handle unclosed <think> tag (e.g., truncated thinking) so thinking prose is never mistaken for JSON
        int unclosedOpenIdx = withoutThink.IndexOf("<think", StringComparison.OrdinalIgnoreCase);
        if (unclosedOpenIdx >= 0)
        {
            string trailingThink = withoutThink[unclosedOpenIdx..].Trim();
            if (!string.IsNullOrEmpty(trailingThink))
                inlineThinkSegments.Add(trailingThink);
            withoutThink = withoutThink[..unclosedOpenIdx];
        }

        string candidate = withoutThink.Trim();

        // 4. Unwrap markdown ```json ... ``` or ``` ... ``` fences if present
        Match fenceMatch = MarkdownFenceRegex().Match(candidate);
        if (fenceMatch.Success)
        {
            candidate = fenceMatch.Groups[1].Value.Trim();
        }

        // 5. Extract the balanced top-level JSON object while respecting string literals & escapes
        string jsonObject = ExtractValidJsonObject(candidate);
        string combinedInlineThinking = string.Join(Environment.NewLine, inlineThinkSegments);

        return (combinedInlineThinking, jsonObject);
    }

    private static string ExtractValidJsonObject(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return string.Empty;

        string? firstBalanced = null;
        int searchFrom = 0;

        while (searchFrom < input.Length)
        {
            int start = input.IndexOf('{', searchFrom);
            if (start < 0)
                break;

            int end = FindMatchingBrace(input, start);
            if (end < 0)
                break;

            string slice = input[start..(end + 1)];
            firstBalanced ??= slice;

            try
            {
                using JsonDocument doc = JsonDocument.Parse(slice, LenientJsonDocOptions);
                if (doc.RootElement.ValueKind == JsonValueKind.Object)
                    return slice;
            }
            catch (JsonException)
            {
                // Continue scanning in case earlier prose contained a non-JSON "{...}"
            }

            searchFrom = start + 1;
        }

        return firstBalanced ?? input.Trim();
    }

    private static int FindMatchingBrace(string text, int openIndex)
    {
        int depth = 0;
        bool inString = false;
        bool escaped = false;

        for (int i = openIndex; i < text.Length; i++)
        {
            char c = text[i];

            if (inString)
            {
                if (escaped)
                {
                    escaped = false;
                }
                else if (c == '\\')
                {
                    escaped = true;
                }
                else if (c == '"')
                {
                    inString = false;
                }

                continue;
            }

            if (c == '"')
            {
                inString = true;
            }
            else if (c == '{')
            {
                depth++;
            }
            else if (c == '}')
            {
                depth--;
                if (depth == 0)
                    return i;
            }
        }

        return -1;
    }

    private static AiExchangeValuationResult NormalizeExchangeValuation(
        AiExchangeValuationResult raw,
        int expectedOfferedCount,
        int expectedRequestedCount)
    {
        return new AiExchangeValuationResult
        {
            OfferedItemPoints = NormalizePointList(raw.OfferedItemPoints, expectedOfferedCount),
            RequestedItemPoints = NormalizePointList(raw.RequestedItemPoints, expectedRequestedCount),
            OfferorBonusPoints = Math.Clamp(raw.OfferorBonusPoints, MinBonusPoints, MaxBonusPoints),
            OffereeBonusPoints = Math.Clamp(raw.OffereeBonusPoints, MinBonusPoints, MaxBonusPoints),
            Note = string.IsNullOrWhiteSpace(raw.Note) ? "AI exchange valuation applied." : raw.Note.Trim()
        };
    }

    private static AiFavourValuationResult NormalizeFavourValuation(
        AiFavourValuationResult raw,
        int expectedRequestedCount)
    {
        return new AiFavourValuationResult
        {
            RequestedItemPoints = NormalizePointList(raw.RequestedItemPoints, expectedRequestedCount),
            BonusPoints = Math.Clamp(raw.BonusPoints, MinBonusPoints, MaxBonusPoints),
            Note = string.IsNullOrWhiteSpace(raw.Note) ? "AI favour valuation applied." : raw.Note.Trim()
        };
    }

    private static AiProofEvaluationResult NormalizeProofEvaluation(AiProofEvaluationResult raw)
    {
        double score = double.IsNaN(raw.Score) || double.IsInfinity(raw.Score)
            ? 0.0
            : Math.Clamp(Math.Round(raw.Score, 1, MidpointRounding.AwayFromZero), 0.0, 100.0);

        string summary = string.IsNullOrWhiteSpace(raw.Summary)
            ? (score >= 50.0 ? "Proof images met the AI completion threshold." : "Proof images did not demonstrate sufficient completion of the deliverables.")
            : raw.Summary.Trim();

        return new AiProofEvaluationResult
        {
            Score = score,
            Summary = summary
        };
    }

    private static List<int> NormalizePointList(List<int>? rawPoints, int expectedCount)
    {
        List<int> normalized = new(expectedCount);
        for (int i = 0; i < expectedCount; i++)
        {
            int value = rawPoints != null && i < rawPoints.Count
                ? rawPoints[i]
                : DefaultFallbackItemPoints;
            normalized.Add(Math.Clamp(value, MinItemPoints, MaxItemPoints));
        }

        return normalized;
    }

    public void Dispose()
    {
        if (_client.IsValueCreated && _client.Value is IDisposable disposable)
            disposable.Dispose();
    }

    [GeneratedRegex(@"<think\b[^>]*>([\s\S]*?)</think>", RegexOptions.IgnoreCase)]
    private static partial Regex ThinkTagRegex();

    [GeneratedRegex(@"```(?:json)?\s*([\s\S]*?)\s*```", RegexOptions.IgnoreCase)]
    private static partial Regex MarkdownFenceRegex();
}
