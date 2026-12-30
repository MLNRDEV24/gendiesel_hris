using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Domain;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.Auth;

/// <summary>Returns null when the credentials are wrong, or the account is inactive or locked.</summary>
public record LoginCommand(
    [Required, EmailAddress] string Email,
    [Required] string Password) : IRequest<AccessToken?>;

public class LoginHandler(UserManager<ApplicationUser> users, TokenService tokens)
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
        return tokens.Create(user, await users.GetRolesAsync(user));
    }
}

public class LoginEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/auth/login",
            async Task<Results<Ok<AccessToken>, UnauthorizedHttpResult>> (
                LoginCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } token
                    ? TypedResults.Ok(token)
                    : TypedResults.Unauthorized());
}
