using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.RoleManagement;

/// <summary>Soft delete. Returns a status code.</summary>
public record DeleteRoleCommand(Guid Id) : IRequest<int>;

public class DeleteRoleHandler(RoleManager<ApplicationRole> roles) : IRequestHandler<DeleteRoleCommand, int>
{
    public async Task<int> Handle(DeleteRoleCommand request, CancellationToken cancellationToken)
    {
        var role = await roles.FindByIdAsync(request.Id.ToString());
        if (role is null)
            return StatusCodes.Status404NotFound;
        if (Roles.All.Contains(role.Name))
            return StatusCodes.Status400BadRequest;

        role.IsActive = false;
        await roles.UpdateAsync(role);
        return StatusCodes.Status204NoContent;
    }
}

public class DeleteRoleEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/roles/{id:guid}",
            async Task<Results<NoContent, NotFound, ProblemHttpResult>> (
                Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeleteRoleCommand(id), ct) switch
                {
                    StatusCodes.Status404NotFound => TypedResults.NotFound(),
                    StatusCodes.Status400BadRequest => TypedResults.Problem(
                        "A built-in role cannot be deactivated.", statusCode: StatusCodes.Status400BadRequest),
                    _ => TypedResults.NoContent()
                })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
