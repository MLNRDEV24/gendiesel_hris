using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveTypes;

public record GetLeaveTypesQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<LeaveTypeResponse>>;

public class GetLeaveTypesHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetLeaveTypesQuery, PagedResult<LeaveTypeResponse>>
{
    public Task<PagedResult<LeaveTypeResponse>> Handle(
        GetLeaveTypesQuery request, CancellationToken cancellationToken)
    {
        var query = db.LeaveTypes.AsNoTracking()
            .Where(l => request.IncludeInactive || l.IsActive)
            .OrderBy(l => l.Title);

        return pagination.PaginateAsync(
            query,
            LeaveTypeResponse.Projection,
            [
                l => l.Title
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetLeaveTypesEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-types",
            async Task<Ok<PagedResult<LeaveTypeResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetLeaveTypesQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization();
}
