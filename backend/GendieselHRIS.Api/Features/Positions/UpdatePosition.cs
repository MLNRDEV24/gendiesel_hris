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
    [Required] bool? IsActive);

public record UpdatePositionCommand(Guid Id, string Name, string? Description, bool IsActive)
    : IRequest<UpdatePositionResult>;

public record UpdatePositionResult(PositionResponse? Position, bool NameTaken = false);

public class UpdatePositionHandler(AppDbContext db)
    : IRequestHandler<UpdatePositionCommand, UpdatePositionResult>
{
    public async Task<UpdatePositionResult> Handle(UpdatePositionCommand request, CancellationToken cancellationToken)
    {
        var position = await db.Positions.FindAsync([request.Id], cancellationToken);
        if (position is null)
            return new(null);

        var name = request.Name.Trim();
        if (await db.Positions.AnyAsync(d => d.Name == name && d.Id != request.Id, cancellationToken))
            return new(null, NameTaken: true);

        position.Name = name;
        position.Description = request.Description?.Trim();
        position.IsActive = request.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return new(PositionResponse.From(position));
    }
}

public class UpdatePositionEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/positions/{id:guid}",
            async Task<Results<Ok<PositionResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdatePositionRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new UpdatePositionCommand(id, request.Name, request.Description, request.IsActive!.Value), ct);

                if (result.NameTaken)
                    return TypedResults.Problem("A position with that name already exists.",
                        statusCode: StatusCodes.Status409Conflict);

                return result.Position is null ? TypedResults.NotFound() : TypedResults.Ok(result.Position);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
