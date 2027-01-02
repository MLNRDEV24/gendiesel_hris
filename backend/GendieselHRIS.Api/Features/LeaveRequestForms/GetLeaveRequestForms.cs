using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

public record GetLeaveRequestFormsQuery(
    Caller Caller, bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<LeaveRequestFormResponse>>;

public class GetLeaveRequestFormsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetLeaveRequestFormsQuery, PagedResult<LeaveRequestFormResponse>>
{
    public async Task<PagedResult<LeaveRequestFormResponse>> Handle(
        GetLeaveRequestFormsQuery request, CancellationToken cancellationToken)
    {
        var query = db.LeaveRequestForms.AsNoTracking()
            .Where(f => request.IncludeInactive || f.IsActive);
        if (!request.Caller.ManagesAll)
        {
            // Their own, and those of the people who report to them. Guid.Empty matches nobody.
            var own = await request.Caller.EmployeeIdAsync(db, cancellationToken) ?? Guid.Empty;
            query = query.Where(f => f.EmployeeId == own || f.Employee.ManagerId == own);
        }

        return await pagination.PaginateAsync(
            query.OrderByDescending(f => f.DateCreated).ThenBy(f => f.Id),
            LeaveRequestFormResponse.Projection,
            [
                f => f.Employee.FirstName + " " + f.Employee.LastName,
                f => f.Employee.EmployeeNumber,
                f => f.LeaveType.Title,
                f => f.Status,
                f => f.Notes
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetLeaveRequestFormsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-request-forms",
            async Task<Ok<PagedResult<LeaveRequestFormResponse>>> (
                ClaimsPrincipal user,
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
            {
                var query = new GetLeaveRequestFormsQuery(
                    Caller.From(user), includeInactive, search, page, rowsPerPage);
                return TypedResults.Ok(await sender.Send(query, ct));
            })
            .RequireAuthorization();
}
