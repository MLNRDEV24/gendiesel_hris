using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.Auth;

/// <summary>Returns null when the credentials are wrong, or the account is inactive or locked.</summary>
public record LoginCommand(
    [Required, EmailAddress] string Email,
    [Required] string Password) : IRequest<AccessToken?>;

public class LoginHandler(UserManager<ApplicationUser> users, TokenService tokens, AppDbContext db)
    : IRequestHandler<LoginCommand, AccessToken?>
{
    public async Task<AccessToken?> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var user = await users.FindByEmailAsync(request.Email);
        if (user is null || !user.IsActive || await users.IsLockedOutAsync(user))
            return null;

        if (!await users.CheckPasswordAsync(user, request.Password))
        {
            await users.AccessFailedAsync(user);
            return null;
        }

        await users.ResetAccessFailedCountAsync(user);
        var roles = await users.GetRolesAsync(user);
        if (await db.IsBlockedByEmployeeRecordAsync(user.Id, roles, cancellationToken))
            return null;

        return tokens.Create(user, roles);
    }
}

/// <summary>The token itself is only in the cookie, out of reach of page scripts.</summary>
public record Session(DateTime ExpiresAtUtc);

public class LoginEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/auth/login",
            async Task<Results<Ok<Session>, UnauthorizedHttpResult>> (
                LoginCommand command, HttpContext context, ISender sender, CancellationToken ct) =>
            {
                if (await sender.Send(command, ct) is not { } token)
                    return TypedResults.Unauthorized();

                SessionCookie.Set(context.Response, token);
                return TypedResults.Ok(new Session(token.ExpiresAtUtc));
            });
}
