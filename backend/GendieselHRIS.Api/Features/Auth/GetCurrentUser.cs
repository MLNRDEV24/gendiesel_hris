using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.Auth;

public record GetCurrentUserQuery(string UserId) : IRequest<CurrentUser?>;

public record CurrentUser(string Id, string Email, string FirstName, string LastName, IList<string> Roles);

public class GetCurrentUserHandler(UserManager<ApplicationUser> users)
    : IRequestHandler<GetCurrentUserQuery, CurrentUser?>
{
    public async Task<CurrentUser?> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken)
    {
        var user = await users.FindByIdAsync(request.UserId);
        if (user is null || !user.IsActive)
            return null;

        return new(user.Id, user.Email!, user.FirstName, user.LastName, await users.GetRolesAsync(user));
    }
}
