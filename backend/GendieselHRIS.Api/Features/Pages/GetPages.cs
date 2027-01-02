using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Pages;

public record GetPagesQuery(string? Search, int Page, int RowsPerPage) : IRequest<PagedResult<PageResponse>>;

public class GetPagesHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetPagesQuery, PagedResult<PageResponse>>
{
    public Task<PagedResult<PageResponse>> Handle(GetPagesQuery request, CancellationToken cancellationToken) =>
        pagination.PaginateAsync(
            db.Pages.AsNoTracking().OrderByDescending(p => p.Views).ThenBy(p => p.Path),
            PageResponse.Projection,
            [
                p => p.Path,
                p => p.Views.ToString()
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
}

public class GetPagesEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/pages",
            async Task<Ok<PagedResult<PageResponse>>> (
                ISender sender,
                CancellationToken ct,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetPagesQuery(search, page, rowsPerPage), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
