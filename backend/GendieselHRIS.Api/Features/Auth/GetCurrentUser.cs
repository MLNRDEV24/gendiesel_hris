using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GendieselHRIS.Api.Features.Auth;

public record GetCurrentUserQuery(Guid UserId) : IRequest<CurrentUser?>;

public record CurrentUser(
    Guid Id, string Email, string FirstName, string LastName, IList<string> Roles, Guid? EmployeeId);

public class GetCurrentUserHandler(UserManager<ApplicationUser> users, AppDbContext db)
    : IRequestHandler<GetCurrentUserQuery, CurrentUser?>
{
    public async Task<CurrentUser?> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken)
    {
        var user = await users.FindByIdAsync(request.UserId.ToString());
        if (user is null || !user.IsActive)
            return null;

        var roles = await users.GetRolesAsync(user);
        if (await db.IsBlockedByEmployeeRecordAsync(user.Id, roles, cancellationToken))
            return null;

        // Someone with an employee record goes by the name on it, which HR can correct.
        var employee = await db.Employees.AsNoTracking()
            .Where(e => e.UserId == user.Id)
            .Select(e => new { e.Id, e.FirstName, e.LastName })
            .SingleOrDefaultAsync(cancellationToken);

        return new(user.Id, user.Email!,
            employee?.FirstName ?? user.FirstName, employee?.LastName ?? user.LastName, roles,
            employee?.Id);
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
