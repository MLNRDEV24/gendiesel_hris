namespace GendieselHRIS.Api.Common;

public static class DotEnv
{
    /// <summary>
    /// Adds the NAME=value lines of a .env file, where "__" in a name means a nested setting.
    /// Blank values are skipped, so they do not hide a setting made elsewhere.
    /// </summary>
    public static void AddDotEnv(this IConfigurationBuilder configuration, string path)
    {
        if (!File.Exists(path))
            return;

        var values = new Dictionary<string, string?>();
        foreach (var line in File.ReadLines(path).Select(l => l.Trim()).Where(l => !l.StartsWith('#')))
        {
            var pair = line.Split('=', 2);
            var value = pair.Length == 2 ? pair[1].Trim().Trim('"') : string.Empty;
            if (value.Length > 0)
                values[pair[0].Trim().Replace("__", ":")] = value;
        }

        configuration.AddInMemoryCollection(values);
    }
}
