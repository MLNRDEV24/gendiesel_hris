using Npgsql;

namespace GendieselHRIS.Api.Common.Persistence;

/// <summary>Hosts such as Neon and Render give a postgresql:// URL, which Npgsql cannot read as it is.</summary>
public static class PostgresConnection
{
    public static string? Normalize(string? value)
    {
        if (value is null || !(value.StartsWith("postgres://") || value.StartsWith("postgresql://")))
            return value;

        var url = new Uri(value);
        var credentials = url.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = url.Host,
            Port = url.Port > 0 ? url.Port : 5432,
            Database = url.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(credentials[0]),
            Password = credentials.Length > 1 ? Uri.UnescapeDataString(credentials[1]) : null
        };

        // Options such as ?sslmode=require&channel_binding=require.
        foreach (var option in url.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var pair = option.Split('=', 2);
            if (pair.Length < 2)
                continue;

            var setting = Uri.UnescapeDataString(pair[1]);
            if (pair[0] == "sslmode")
                builder.SslMode = Enum.Parse<SslMode>(setting.Replace("-", ""), ignoreCase: true);
            else if (pair[0] == "channel_binding")
                builder.ChannelBinding = Enum.Parse<ChannelBinding>(setting, ignoreCase: true);
        }

        return builder.ConnectionString;
    }
}
