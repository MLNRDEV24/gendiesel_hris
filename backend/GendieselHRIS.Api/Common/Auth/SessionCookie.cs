namespace GendieselHRIS.Api.Common.Auth;

/// <summary>
/// Holds the sign-in token of the web app. Page scripts cannot read it (HttpOnly), it travels only
/// over HTTPS (Secure), and other sites cannot make the browser send it (SameSite=Strict).
/// </summary>
public static class SessionCookie
{
    public const string Name = "gendiesel.session";

    public static void Set(HttpResponse response, AccessToken token) =>
        response.Cookies.Append(Name, token.Token, Options(token.ExpiresAtUtc));

    public static void Clear(HttpResponse response) => response.Cookies.Delete(Name, Options(null));

    private static CookieOptions Options(DateTimeOffset? expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/",
        Expires = expires,
        IsEssential = true
    };
}
