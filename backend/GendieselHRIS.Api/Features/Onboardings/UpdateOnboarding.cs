using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Onboardings;

public record UpdateOnboardingRequest(
    [Required, MaxLength(100)] string DocumentTitle,
    [Required] bool? IsRequired,
    [Required] bool? IsActive);

public record UpdateOnboardingCommand(Guid Id, string DocumentTitle, bool IsRequired, bool IsActive)
    : IRequest<UpdateOnboardingResult>;

public record UpdateOnboardingResult(OnboardingResponse? Onboarding, bool DocumentTitleTaken = false);

public class UpdateOnboardingHandler(AppDbContext db)
    : IRequestHandler<UpdateOnboardingCommand, UpdateOnboardingResult>
{
    public async Task<UpdateOnboardingResult> Handle(UpdateOnboardingCommand request, CancellationToken cancellationToken)
    {
        var onboarding = await db.Onboardings.FindAsync([request.Id], cancellationToken);
        if (onboarding is null)
            return new(null);

        var documentTitle = request.DocumentTitle.Trim();
        if (await db.Onboardings.AnyAsync(o => o.DocumentTitle == documentTitle && o.Id != request.Id, cancellationToken))
            return new(null, DocumentTitleTaken: true);

        onboarding.DocumentTitle = documentTitle;
        onboarding.IsRequired = request.IsRequired;
        onboarding.IsActive = request.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return new(OnboardingResponse.From(onboarding));
    }
}

public class UpdateOnboardingEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/onboardings/{id:guid}",
            async Task<Results<Ok<OnboardingResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdateOnboardingRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new UpdateOnboardingCommand(id, request.DocumentTitle, request.IsRequired!.Value, request.IsActive!.Value), ct);

                if (result.DocumentTitleTaken)
                    return TypedResults.Problem("An onboarding document with that title already exists.",
                        statusCode: StatusCodes.Status409Conflict);

                return result.Onboarding is null ? TypedResults.NotFound() : TypedResults.Ok(result.Onboarding);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
