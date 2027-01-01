using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record GetManpowerFormsQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<ManpowerFormResponse>>;

public class GetManpowerFormsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetManpowerFormsQuery, PagedResult<ManpowerFormResponse>>
{
    public Task<PagedResult<ManpowerFormResponse>> Handle(
        GetManpowerFormsQuery request, CancellationToken cancellationToken)
    {
        var query = db.ManpowerForms.AsNoTracking()
            .Where(f => request.IncludeInactive || f.IsActive)
            .OrderByDescending(f => f.DateCreated).ThenBy(f => f.Id);

        return pagination.PaginateAsync(
            query,
            ManpowerFormResponse.Projection,
            [
                f => f.JobTitle,
                f => f.Description
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetManpowerFormsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/manpower-forms",
            async Task<Ok<PagedResult<ManpowerFormResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetManpowerFormsQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
