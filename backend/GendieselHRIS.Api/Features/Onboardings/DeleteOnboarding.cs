using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.Onboardings;

/// <summary>Soft delete: the row is kept and marked inactive. Returns false when not found.</summary>
public record DeleteOnboardingCommand(Guid Id) : IRequest<bool>;

public class DeleteOnboardingHandler(AppDbContext db) : IRequestHandler<DeleteOnboardingCommand, bool>
{
    public async Task<bool> Handle(DeleteOnboardingCommand request, CancellationToken cancellationToken)
    {
        var onboarding = await db.Onboardings.FindAsync([request.Id], cancellationToken);
        if (onboarding is null)
            return false;

        onboarding.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public class DeleteOnboardingEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/onboardings/{id:guid}",
            async Task<Results<NoContent, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeleteOnboardingCommand(id), ct)
                    ? TypedResults.NoContent()
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
