using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record ManpowerFormResponse(
    Guid Id,
    string JobTitle,
    string? Description,
    ManpowerFormStatus Status,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated)
{
    public static readonly Expression<Func<ManpowerForm, ManpowerFormResponse>> Projection =
        f => new(f.Id, f.JobTitle, f.Description, f.Status, f.IsActive, f.DateCreated, f.DateUpdated);

    public static readonly Func<ManpowerForm, ManpowerFormResponse> From = Projection.Compile();
}
