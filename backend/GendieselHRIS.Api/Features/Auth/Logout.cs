using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;

namespace GendieselHRIS.Api.Features.Auth;

/// <summary>Removes the session cookie. Open to anyone, so an expired session can still be cleared.</summary>
public class LogoutEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/auth/logout", (HttpContext context) =>
        {
            SessionCookie.Clear(context.Response);
            return TypedResults.NoContent();
        });
}
