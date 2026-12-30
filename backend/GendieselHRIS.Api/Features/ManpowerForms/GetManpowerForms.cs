using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record GetManpowerFormsQuery(bool IncludeInactive, int Page, int PageSize)
    : IRequest<PagedResult<ManpowerFormResponse>>;

public class GetManpowerFormsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetManpowerFormsQuery, PagedResult<ManpowerFormResponse>>
{
    public Task<PagedResult<ManpowerFormResponse>> Handle(
        GetManpowerFormsQuery request, CancellationToken cancellationToken)
    {
        var query = db.ManpowerForms.AsNoTracking()
            .Where(f => request.IncludeInactive || f.IsActive)
            .OrderByDescending(f => f.DateCreated).ThenBy(f => f.Id)
            .Select(ManpowerFormResponse.Projection);

        return pagination.PaginateAsync(query, request.Page, request.PageSize, cancellationToken);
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
                int page = 1,
                int pageSize = PaginationService.DefaultPageSize) =>
                TypedResults.Ok(await sender.Send(new GetManpowerFormsQuery(includeInactive, page, pageSize), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
