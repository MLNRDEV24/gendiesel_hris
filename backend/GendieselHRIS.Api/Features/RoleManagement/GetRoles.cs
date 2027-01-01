using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.RoleManagement;

public record GetRolesQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage) : IRequest<PagedResult<RoleResponse>>;

public class GetRolesHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetRolesQuery, PagedResult<RoleResponse>>
{
    public Task<PagedResult<RoleResponse>> Handle(GetRolesQuery request, CancellationToken cancellationToken)
    {
        var query = db.Roles.AsNoTracking()
            .Where(r => request.IncludeInactive || r.IsActive)
            .OrderBy(r => r.NormalizedName);

        return pagination.PaginateAsync(
            query,
            RoleResponse.Projection,
            [
                r => r.Name,
                r => r.Description
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetRolesEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/roles",
            async Task<Ok<PagedResult<RoleResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetRolesQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
