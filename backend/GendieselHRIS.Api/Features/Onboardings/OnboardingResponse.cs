using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.Onboardings;

public record OnboardingResponse(
    Guid Id, string DocumentTitle, bool IsRequired, bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<Onboarding, OnboardingResponse>> Projection =
        o => new(o.Id, o.DocumentTitle, o.IsRequired, o.IsActive, o.DateCreated, o.DateUpdated);

    public static readonly Func<Onboarding, OnboardingResponse> From = Projection.Compile();
}
