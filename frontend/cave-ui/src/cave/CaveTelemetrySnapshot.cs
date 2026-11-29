using System.Text.Json;
using System.Text.Json.Serialization;

namespace CaveSharpEngine.Telemetry;

public sealed record TeleCellSnapshotDto(
    [property: JsonPropertyName("cellId")] string? CellId,
    [property: JsonPropertyName("signalStrength")] double? SignalStrength,
    [property: JsonPropertyName("coherence")] double? Coherence,
    [property: JsonPropertyName("tick")] long? Tick,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("updatedAt")] string? UpdatedAt
);

public sealed record EngineTelemetrySnapshotDto(
    [property: JsonPropertyName("source")] string? Source,
    [property: JsonPropertyName("character")] string? Character,
    [property: JsonPropertyName("chamberId")] string? ChamberId,
    [property: JsonPropertyName("waveBand")] string? WaveBand,
    [property: JsonPropertyName("fractalDepth")] int? FractalDepth,
    [property: JsonPropertyName("tension")] double? Tension,
    [property: JsonPropertyName("ecology")] double? Ecology,
    [property: JsonPropertyName("threat")] double? Threat,
    [property: JsonPropertyName("corruption")] double? Corruption,
    [property: JsonPropertyName("komodoAlert")] double? KomodoAlert,
    [property: JsonPropertyName("goldenBoughClaimed")] bool? GoldenBoughClaimed,
    [property: JsonPropertyName("teleCell")] TeleCellSnapshotDto? TeleCell
);

public static class CaveTelemetryEmitter
{
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public static EngineTelemetrySnapshotDto BuildSnapshot(
        long tick,
        string chamberId,
        string character,
        int fractalDepth,
        string waveBand,
        double tension,
        double ecology,
        double komodoAlert,
        bool goldenBoughClaimed,
        double signalStrength,
        double coherence,
        string cellStatus = "nominal")
    {
        return new EngineTelemetrySnapshotDto(
            Source: "CaveSharp-OS",
            Character: character,
            ChamberId: chamberId,
            WaveBand: waveBand,
            FractalDepth: fractalDepth,
            Tension: Math.Clamp(tension, 0, 100),
            Ecology: Math.Clamp(ecology, 0, 100),
            Threat: null,
            Corruption: null,
            KomodoAlert: Math.Clamp(komodoAlert, 0, 100),
            GoldenBoughClaimed: goldenBoughClaimed,
            TeleCell: new TeleCellSnapshotDto(
                CellId: "telecell-01",
                SignalStrength: Math.Clamp(signalStrength, 0, 100),
                Coherence: Math.Clamp(coherence, 0, 100),
                Tick: tick,
                Status: cellStatus,
                UpdatedAt: DateTimeOffset.UtcNow.ToString("O")
            )
        );
    }

    public static string ToJson(EngineTelemetrySnapshotDto snapshot)
        => JsonSerializer.Serialize(snapshot, SerializerOptions);

    public static async Task WriteSnapshotFileAsync(
        string outputPath,
        EngineTelemetrySnapshotDto snapshot,
        CancellationToken cancellationToken = default)
    {
        var directory = Path.GetDirectoryName(outputPath);
        if (!string.IsNullOrWhiteSpace(directory))
        {
            Directory.CreateDirectory(directory);
        }

        var json = ToJson(snapshot);
        await File.WriteAllTextAsync(outputPath, json, cancellationToken);
    }
}