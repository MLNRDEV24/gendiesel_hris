using System.Linq.Expressions;
using System.Security.Claims;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record ManpowerFormResponse(
    Guid Id,
    string JobTitle,
    string? Description,
    ManpowerFormStatus Status,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated,
    decimal? AnnualSalaryBudget)
{
    /// <summary>The largest budget the column holds.</summary>
    public const double MaxBudget = 999_999_999_999.99;

    /// <summary>The form as this user may see it: the budget is blank for everyone but HR.</summary>
    public ManpowerFormResponse For(ClaimsPrincipal user) =>
        user.IsInRole(Roles.HR) ? this : this with { AnnualSalaryBudget = null };

    public static readonly Expression<Func<ManpowerForm, ManpowerFormResponse>> Projection =
        f => new(f.Id, f.JobTitle, f.Description, f.Status, f.IsActive, f.DateCreated, f.DateUpdated,
            f.AnnualSalaryBudget);

    public static readonly Func<ManpowerForm, ManpowerFormResponse> From = Projection.Compile();
}
