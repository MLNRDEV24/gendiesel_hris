using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.AuditLogs;

public record GetAuditLogsQuery(string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<AuditLogResponse>>;

public class GetAuditLogsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetAuditLogsQuery, PagedResult<AuditLogResponse>>
{
    public Task<PagedResult<AuditLogResponse>> Handle(GetAuditLogsQuery request, CancellationToken cancellationToken) =>
        pagination.PaginateAsync(
            db.AuditLogs.AsNoTracking().OrderByDescending(a => a.DateCreated).ThenByDescending(a => a.Id),
            AuditLogResponse.Projection,
            [
                a => a.Action,
                a => a.Method,
                a => a.Path,
                a => a.UserEmail,
                a => a.StatusCode.ToString()
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
}

public class GetAuditLogsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/audit-logs",
            async Task<Ok<PagedResult<AuditLogResponse>>> (
                ISender sender,
                CancellationToken ct,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetAuditLogsQuery(search, page, rowsPerPage), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
