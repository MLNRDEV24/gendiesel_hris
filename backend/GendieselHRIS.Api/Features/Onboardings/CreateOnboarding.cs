using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Onboardings;

/// <summary>Returns null when another onboarding document already has the title.</summary>
public record CreateOnboardingCommand(
    [Required, MaxLength(100)] string DocumentTitle,
    [Required] bool? IsRequired) : IRequest<OnboardingResponse?>;

public class CreateOnboardingHandler(AppDbContext db)
    : IRequestHandler<CreateOnboardingCommand, OnboardingResponse?>
{
    public async Task<OnboardingResponse?> Handle(CreateOnboardingCommand request, CancellationToken cancellationToken)
    {
        var documentTitle = request.DocumentTitle.Trim();
        if (await db.Onboardings.AnyAsync(o => o.DocumentTitle == documentTitle, cancellationToken))
            return null;

        var onboarding = new Onboarding { DocumentTitle = documentTitle, IsRequired = request.IsRequired!.Value };
        db.Onboardings.Add(onboarding);
        await db.SaveChangesAsync(cancellationToken);

        return OnboardingResponse.From(onboarding);
    }
}

public class CreateOnboardingEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/onboardings",
            async Task<Results<Created<OnboardingResponse>, ProblemHttpResult>> (
                CreateOnboardingCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } onboarding
                    ? TypedResults.Created($"/api/onboardings/{onboarding.Id}", onboarding)
                    : TypedResults.Problem("An onboarding document with that title already exists.",
                        statusCode: StatusCodes.Status409Conflict))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
