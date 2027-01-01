using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

public record GetEmployeesQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<EmployeeResponse>>;

public class GetEmployeesHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetEmployeesQuery, PagedResult<EmployeeResponse>>
{
    public Task<PagedResult<EmployeeResponse>> Handle(GetEmployeesQuery request, CancellationToken cancellationToken)
    {
        var query = db.Employees.AsNoTracking()
            .Where(e => request.IncludeInactive || e.IsActive)
            .OrderBy(e => e.LastName).ThenBy(e => e.FirstName).ThenBy(e => e.EmployeeNumber);

        return pagination.PaginateAsync(
            query,
            EmployeeResponse.Projection,
            [
                e => e.EmployeeNumber,
                e => e.FirstName + " " + e.LastName,
                e => e.LastName + ", " + e.FirstName,
                e => e.Email,
                e => e.PhoneNumber,
                e => e.Department.Name,
                e => e.Position.Name
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetEmployeesEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/employees",
            async Task<Ok<PagedResult<EmployeeResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetEmployeesQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
