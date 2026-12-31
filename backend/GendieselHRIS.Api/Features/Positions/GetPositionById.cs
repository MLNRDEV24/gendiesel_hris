using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record GetPositionByIdQuery(Guid Id) : IRequest<PositionResponse?>;

public class GetPositionByIdHandler(AppDbContext db)
    : IRequestHandler<GetPositionByIdQuery, PositionResponse?>
{
    public Task<PositionResponse?> Handle(GetPositionByIdQuery request, CancellationToken cancellationToken) =>
        db.Positions.AsNoTracking()
            .Where(d => d.Id == request.Id)
            .Select(PositionResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetPositionByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/positions/{id:guid}",
            async Task<Results<Ok<PositionResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetPositionByIdQuery(id), ct) is { } position
                    ? TypedResults.Ok(position)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
