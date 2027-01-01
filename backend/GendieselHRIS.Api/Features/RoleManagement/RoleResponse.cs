using System.Linq.Expressions;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.RoleManagement;

public record RoleResponse(
    Guid Id, string Name, string? Description, bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    /// <summary>The roles the code itself checks for. They cannot be renamed or deactivated.</summary>
    public bool IsBuiltIn => Roles.All.Contains(Name);

    public static readonly Expression<Func<ApplicationRole, RoleResponse>> Projection =
        r => new(r.Id, r.Name!, r.Description, r.IsActive, r.DateCreated, r.DateUpdated);

    public static readonly Func<ApplicationRole, RoleResponse> From = Projection.Compile();
}
