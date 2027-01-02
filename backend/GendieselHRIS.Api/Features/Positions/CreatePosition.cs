using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record CreatePositionCommand(
    [Required, MaxLength(100)] string Name,
    [MaxLength(500)] string? Description,
    [Required] Guid? DepartmentId) : IRequest<PositionResult>;

public class CreatePositionHandler(AppDbContext db)
    : IRequestHandler<CreatePositionCommand, PositionResult>
{
    public async Task<PositionResult> Handle(CreatePositionCommand request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await db.Positions.AnyAsync(p => p.Name == name, cancellationToken))
            return new(null, PositionError.NameTaken);

        if (!await db.Departments.AnyAsync(d => d.Id == request.DepartmentId && d.IsActive, cancellationToken))
            return new(null, PositionError.InvalidDepartment);

        var position = new Position
        {
            Name = name,
            Description = request.Description?.Trim(),
            DepartmentId = request.DepartmentId
        };
        db.Positions.Add(position);
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetSavedPositionAsync(position.Id, cancellationToken));
    }
}

public class CreatePositionEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/positions",
            async Task<Results<Created<PositionResponse>, ProblemHttpResult>> (
                CreatePositionCommand command, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(command, ct);
                return result.Position is { } position
                    ? TypedResults.Created($"/api/positions/{position.Id}", position)
                    : result.Error.ToProblem();
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
