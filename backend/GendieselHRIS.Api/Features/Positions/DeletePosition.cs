using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.Positions;

/// <summary>Soft delete: the row is kept and marked inactive. Returns false when not found.</summary>
public record DeletePositionCommand(Guid Id) : IRequest<bool>;

public class DeletePositionHandler(AppDbContext db) : IRequestHandler<DeletePositionCommand, bool>
{
    public async Task<bool> Handle(DeletePositionCommand request, CancellationToken cancellationToken)
    {
        var position = await db.Positions.FindAsync([request.Id], cancellationToken);
        if (position is null)
            return false;

        position.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public class DeletePositionEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/positions/{id:guid}",
            async Task<Results<NoContent, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeletePositionCommand(id), ct)
                    ? TypedResults.NoContent()
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
