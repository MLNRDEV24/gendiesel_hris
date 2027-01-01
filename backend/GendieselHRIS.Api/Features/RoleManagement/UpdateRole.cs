using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.RoleManagement;

public record UpdateRoleRequest(
    [Required, MaxLength(50)] string Name,
    [MaxLength(500)] string? Description,
    [Required] bool? IsActive);

public record UpdateRoleCommand(Guid Id, string Name, string? Description, bool IsActive)
    : IRequest<UpdateRoleResult>;

public record UpdateRoleResult(RoleResponse? Role, int Status = 200, string? Error = null);

public class UpdateRoleHandler(RoleManager<ApplicationRole> roles)
    : IRequestHandler<UpdateRoleCommand, UpdateRoleResult>
{
    public async Task<UpdateRoleResult> Handle(UpdateRoleCommand request, CancellationToken cancellationToken)
    {
        var role = await roles.FindByIdAsync(request.Id.ToString());
        if (role is null)
            return new(null, StatusCodes.Status404NotFound);

        var name = request.Name.Trim();
        if (Roles.All.Contains(role.Name) && (name != role.Name || !request.IsActive))
            return new(null, StatusCodes.Status400BadRequest, "A built-in role cannot be renamed or deactivated.");

        role.Name = name;
        role.Description = request.Description?.Trim();
        role.IsActive = request.IsActive;
        var result = await roles.UpdateAsync(role);

        return result.Succeeded
            ? new(RoleResponse.From(role))
            : new(null, StatusCodes.Status409Conflict, "A role with that name already exists.");
    }
}

public class UpdateRoleEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/roles/{id:guid}",
            async Task<Results<Ok<RoleResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdateRoleRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new UpdateRoleCommand(id, request.Name, request.Description, request.IsActive!.Value), ct);

                if (result.Status == StatusCodes.Status404NotFound)
                    return TypedResults.NotFound();

                return result.Role is { } role
                    ? TypedResults.Ok(role)
                    : TypedResults.Problem(result.Error, statusCode: result.Status);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
