using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record GetPositionsQuery(bool IncludeInactive, int Page, int PageSize)
    : IRequest<PagedResult<PositionResponse>>;

public class GetPositionsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetPositionsQuery, PagedResult<PositionResponse>>
{
    public Task<PagedResult<PositionResponse>> Handle(
        GetPositionsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Positions.AsNoTracking()
            .Where(d => request.IncludeInactive || d.IsActive)
            .OrderBy(d => d.Name)
            .Select(PositionResponse.Projection);

        return pagination.PaginateAsync(query, request.Page, request.PageSize, cancellationToken);
    }
}

public class GetPositionsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/positions",
            async Task<Ok<PagedResult<PositionResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                int page = 1,
                int pageSize = PaginationService.DefaultPageSize) =>
                TypedResults.Ok(await sender.Send(new GetPositionsQuery(includeInactive, page, pageSize), ct)))
            .RequireAuthorization();
}
