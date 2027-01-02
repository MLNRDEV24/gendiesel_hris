using System.Text;
using System.Text.Json;

namespace GendieselHRIS.Api.Common.Auditing;

/// <summary>Prepares a request body for the audit log.</summary>
public static class AuditBody
{
    private const int MaxBytes = 32 * 1024;

    /// <summary>
    /// Property names containing any of these have their values masked. The salary budget is for HR
    /// only, and admins read the log.
    /// </summary>
    private static readonly string[] Secrets = ["password", "token", "secret", "salary", "budget"];

    /// <summary>
    /// The JSON body with private values masked, leaving the request readable by the endpoint. Null when
    /// there is no JSON body, or it cannot be parsed: unchecked text could hold a password.
    /// </summary>
    public static async Task<string?> ReadAsync(HttpRequest request)
    {
        if (!request.HasJsonContentType())
            return null;

        request.EnableBuffering();
        var buffer = new byte[MaxBytes + 1];
        var length = await request.Body.ReadAtLeastAsync(buffer, buffer.Length, throwOnEndOfStream: false);
        request.Body.Position = 0;

        if (length == 0)
            return null;

        return length > MaxBytes ? """{"truncated":true}""" : Mask(buffer.AsMemory(0, length));
    }

    private static string? Mask(ReadOnlyMemory<byte> json)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            using var output = new MemoryStream();
            using (var writer = new Utf8JsonWriter(output))
                Write(writer, document.RootElement);

            return Encoding.UTF8.GetString(output.ToArray());
        }
        catch (Exception exception) when (exception is JsonException or InvalidOperationException or ArgumentException)
        {
            return null;
        }
    }

    private static void Write(Utf8JsonWriter writer, JsonElement element)
    {
        switch (element.ValueKind)
        {
            case JsonValueKind.Object:
                writer.WriteStartObject();
                foreach (var property in element.EnumerateObject())
                {
                    writer.WritePropertyName(property.Name);
                    if (Secrets.Any(s => property.Name.Contains(s, StringComparison.OrdinalIgnoreCase)))
                        writer.WriteStringValue("***");
                    else
                        Write(writer, property.Value);
                }
                writer.WriteEndObject();
                break;
            case JsonValueKind.Array:
                writer.WriteStartArray();
                foreach (var item in element.EnumerateArray())
                    Write(writer, item);
                writer.WriteEndArray();
                break;
            default:
                element.WriteTo(writer);
                break;
        }
    }
}
