using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record UpdatePositionRequest(
    [Required, MaxLength(100)] string Name,
    [MaxLength(500)] string? Description,
    [Required] Guid? DepartmentId,
    [Required] bool? IsActive);

public record UpdatePositionCommand(Guid Id, UpdatePositionRequest Request) : IRequest<PositionResult>;

public class UpdatePositionHandler(AppDbContext db)
    : IRequestHandler<UpdatePositionCommand, PositionResult>
{
    public async Task<PositionResult> Handle(UpdatePositionCommand command, CancellationToken cancellationToken)
    {
        var position = await db.Positions.FindAsync([command.Id], cancellationToken);
        if (position is null)
            return new(null);

        var request = command.Request;
        var name = request.Name.Trim();
        if (await db.Positions.AnyAsync(p => p.Name == name && p.Id != command.Id, cancellationToken))
            return new(null, PositionError.NameTaken);

        // A position in a department that was later deactivated can still be edited.
        if (position.DepartmentId != request.DepartmentId
            && !await db.Departments.AnyAsync(d => d.Id == request.DepartmentId && d.IsActive, cancellationToken))
            return new(null, PositionError.InvalidDepartment);

        position.Name = name;
        position.Description = request.Description?.Trim();
        position.DepartmentId = request.DepartmentId;
        position.IsActive = request.IsActive!.Value;
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetSavedPositionAsync(position.Id, cancellationToken));
    }
}

public class UpdatePositionEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/positions/{id:guid}",
            async Task<Results<Ok<PositionResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdatePositionRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new UpdatePositionCommand(id, request), ct);
                if (result.Error != PositionError.None)
                    return result.Error.ToProblem();

                return result.Position is null ? TypedResults.NotFound() : TypedResults.Ok(result.Position);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
