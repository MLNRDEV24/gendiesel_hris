using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.RoleManagement;

/// <summary>Returns null when the name is taken.</summary>
public record CreateRoleCommand(
    [Required, MaxLength(50)] string Name,
    [MaxLength(500)] string? Description) : IRequest<RoleResponse?>;

public class CreateRoleHandler(RoleManager<ApplicationRole> roles)
    : IRequestHandler<CreateRoleCommand, RoleResponse?>
{
    public async Task<RoleResponse?> Handle(CreateRoleCommand request, CancellationToken cancellationToken)
    {
        var role = new ApplicationRole { Name = request.Name.Trim(), Description = request.Description?.Trim() };
        var result = await roles.CreateAsync(role);

        return result.Succeeded ? RoleResponse.From(role) : null;
    }
}

public class CreateRoleEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/roles",
            async Task<Results<Created<RoleResponse>, ProblemHttpResult>> (
                CreateRoleCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } role
                    ? TypedResults.Created($"/api/roles/{role.Id}", role)
                    : TypedResults.Problem("A role with that name already exists.",
                        statusCode: StatusCodes.Status409Conflict))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
