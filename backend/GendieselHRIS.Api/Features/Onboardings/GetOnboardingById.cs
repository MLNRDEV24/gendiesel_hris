using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Onboardings;

public record GetOnboardingByIdQuery(Guid Id) : IRequest<OnboardingResponse?>;

public class GetOnboardingByIdHandler(AppDbContext db)
    : IRequestHandler<GetOnboardingByIdQuery, OnboardingResponse?>
{
    public Task<OnboardingResponse?> Handle(GetOnboardingByIdQuery request, CancellationToken cancellationToken) =>
        db.Onboardings.AsNoTracking()
            .Where(o => o.Id == request.Id)
            .Select(OnboardingResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetOnboardingByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/onboardings/{id:guid}",
            async Task<Results<Ok<OnboardingResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetOnboardingByIdQuery(id), ct) is { } onboarding
                    ? TypedResults.Ok(onboarding)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
