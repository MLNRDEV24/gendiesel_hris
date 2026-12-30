using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GendieselHRIS.Api.Features.Auth;

public record GetCurrentUserQuery(Guid UserId) : IRequest<CurrentUser?>;

public record CurrentUser(Guid Id, string Email, string FirstName, string LastName, IList<string> Roles);

public class GetCurrentUserHandler(UserManager<ApplicationUser> users)
    : IRequestHandler<GetCurrentUserQuery, CurrentUser?>
{
    public async Task<CurrentUser?> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken)
    {
        var user = await users.FindByIdAsync(request.UserId.ToString());
        if (user is null || !user.IsActive)
            return null;

        return new(user.Id, user.Email!, user.FirstName, user.LastName, await users.GetRolesAsync(user));
    }
}

public class GetCurrentUserEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/auth/me",
            async Task<Results<Ok<CurrentUser>, UnauthorizedHttpResult>> (
                ClaimsPrincipal principal, ISender sender, CancellationToken ct) =>
            {
                var userId = Guid.Parse(principal.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
                return await sender.Send(new GetCurrentUserQuery(userId), ct) is { } user
                    ? TypedResults.Ok(user)
                    : TypedResults.Unauthorized();
            })
            .RequireAuthorization();
}
