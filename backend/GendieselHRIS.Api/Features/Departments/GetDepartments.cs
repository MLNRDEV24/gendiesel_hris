using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Departments;

public record GetDepartmentsQuery(bool IncludeInactive, int Page, int PageSize)
    : IRequest<PagedResult<DepartmentResponse>>;

public class GetDepartmentsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetDepartmentsQuery, PagedResult<DepartmentResponse>>
{
    public Task<PagedResult<DepartmentResponse>> Handle(
        GetDepartmentsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Departments.AsNoTracking()
            .Where(d => request.IncludeInactive || d.IsActive)
            .OrderBy(d => d.Name)
            .Select(DepartmentResponse.Projection);

        return pagination.PaginateAsync(query, request.Page, request.PageSize, cancellationToken);
    }
}

public class GetDepartmentsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/departments",
            async Task<Ok<PagedResult<DepartmentResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                int page = 1,
                int pageSize = PaginationService.DefaultPageSize) =>
                TypedResults.Ok(await sender.Send(new GetDepartmentsQuery(includeInactive, page, pageSize), ct)))
            .RequireAuthorization();
}
