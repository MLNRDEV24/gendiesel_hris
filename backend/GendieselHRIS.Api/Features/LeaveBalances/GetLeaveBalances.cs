using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveBalances;

public record GetLeaveBalancesQuery(Caller Caller, bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<LeaveBalanceResponse>>;

public class GetLeaveBalancesHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetLeaveBalancesQuery, PagedResult<LeaveBalanceResponse>>
{
    public async Task<PagedResult<LeaveBalanceResponse>> Handle(
        GetLeaveBalancesQuery request, CancellationToken cancellationToken)
    {
        var query = db.LeaveBalances.AsNoTracking()
            .Where(b => request.IncludeInactive || b.IsActive);
        if (!request.Caller.ManagesAll)
        {
            var own = await request.Caller.EmployeeIdAsync(db, cancellationToken);
            query = query.Where(b => b.EmployeeId == own);
        }

        return await pagination.PaginateAsync(
            query.OrderBy(b => b.Employee.LastName).ThenBy(b => b.Employee.FirstName)
                .ThenBy(b => b.LeaveType.Title).ThenBy(b => b.Id),
            LeaveBalanceResponse.Projection,
            [
                b => b.Employee.FirstName + " " + b.Employee.LastName,
                b => b.Employee.EmployeeNumber,
                b => b.LeaveType.Title
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetLeaveBalancesEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-balances",
            async Task<Ok<PagedResult<LeaveBalanceResponse>>> (
                ClaimsPrincipal user,
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
            {
                var query = new GetLeaveBalancesQuery(Caller.From(user), includeInactive, search, page, rowsPerPage);
                return TypedResults.Ok(await sender.Send(query, ct));
            })
            .RequireAuthorization();
}
