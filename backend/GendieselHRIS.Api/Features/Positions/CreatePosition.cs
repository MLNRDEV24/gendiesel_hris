using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

/// <summary>Returns null when another position already has the name.</summary>
public record CreatePositionCommand(
    [Required, MaxLength(100)] string Name,
    [MaxLength(500)] string? Description) : IRequest<PositionResponse?>;

public class CreatePositionHandler(AppDbContext db)
    : IRequestHandler<CreatePositionCommand, PositionResponse?>
{
    public async Task<PositionResponse?> Handle(CreatePositionCommand request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await db.Positions.AnyAsync(d => d.Name == name, cancellationToken))
            return null;

        var position = new Position { Name = name, Description = request.Description?.Trim() };
        db.Positions.Add(position);
        await db.SaveChangesAsync(cancellationToken);

        return PositionResponse.From(position);
    }
}

public class CreatePositionEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/positions",
            async Task<Results<Created<PositionResponse>, ProblemHttpResult>> (
                CreatePositionCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } position
                    ? TypedResults.Created($"/api/positions/{position.Id}", position)
                    : TypedResults.Problem("A position with that name already exists.",
                        statusCode: StatusCodes.Status409Conflict))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
