using System.Linq.Expressions;
using GendieselHRIS.Api.Domain;

namespace GendieselHRIS.Api.Features.Departments;

public record DepartmentResponse(
    Guid Id, string Name, string? Description, bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<Department, DepartmentResponse>> Projection =
        d => new(d.Id, d.Name, d.Description, d.IsActive, d.DateCreated, d.DateUpdated);

    public static readonly Func<Department, DepartmentResponse> From = Projection.Compile();
}
