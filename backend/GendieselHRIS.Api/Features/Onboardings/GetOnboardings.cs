using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Onboardings;

public record GetOnboardingsQuery(bool IncludeInactive, string? Search, int Page, int RowsPerPage)
    : IRequest<PagedResult<OnboardingResponse>>;

public class GetOnboardingsHandler(AppDbContext db, IPaginationService pagination)
    : IRequestHandler<GetOnboardingsQuery, PagedResult<OnboardingResponse>>
{
    public Task<PagedResult<OnboardingResponse>> Handle(
        GetOnboardingsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Onboardings.AsNoTracking()
            .Where(o => request.IncludeInactive || o.IsActive)
            .OrderBy(o => o.DocumentTitle);

        return pagination.PaginateAsync(
            query,
            OnboardingResponse.Projection,
            [
                o => o.DocumentTitle
            ],
            request.Search, request.Page, request.RowsPerPage, cancellationToken);
    }
}

public class GetOnboardingsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/onboardings",
            async Task<Ok<PagedResult<OnboardingResponse>>> (
                ISender sender,
                CancellationToken ct,
                bool includeInactive = false,
                string? search = null,
                int page = 1,
                int rowsPerPage = PaginationService.DefaultRowsPerPage) =>
                TypedResults.Ok(await sender.Send(new GetOnboardingsQuery(includeInactive, search, page, rowsPerPage), ct)))
            .RequireAuthorization();
}
