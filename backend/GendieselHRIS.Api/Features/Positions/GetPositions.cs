using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record GetPositionsQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<PositionResponse>>;

public class GetPositionsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetPositionsQuery, PagedResult<PositionResponse>>
{
    public Task<PagedResult<PositionResponse>> Handle(
        GetPositionsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Positions.AsNoTracking()
            .Where(d => request.IncludeInactive || d.IsActive)
            .OrderBy(d => d.Name);

        return pagination.PaginateAsync(
            query,
            PositionResponse.Projection,
            [
                p => p.Name,
                p => p.Description,
                p => p.Department!.Name
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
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
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetPositionsQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization();
}
