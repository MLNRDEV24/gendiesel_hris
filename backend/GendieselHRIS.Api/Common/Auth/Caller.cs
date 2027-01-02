using System.Security.Claims;
using GendieselHRIS.Api.Common.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GendieselHRIS.Api.Common.Auth;

/// <summary>
/// Who is asking, for records that belong to an employee. Admins and HR manage everyone's; anyone else
/// sees and changes only their own.
/// </summary>
public record Caller(Guid UserId, bool ManagesAll)
{
    public static Caller From(ClaimsPrincipal user) =>
        new(Guid.Parse(user.FindFirstValue(JwtRegisteredClaimNames.Sub)!),
            user.IsInRole(Roles.Admin) || user.IsInRole(Roles.HR));

    /// <summary>The caller's employee record, or null when the account has none.</summary>
    public Task<Guid?> EmployeeIdAsync(AppDbContext db, CancellationToken cancellationToken) =>
        db.Employees.Where(e => e.UserId == UserId).Select(e => (Guid?)e.Id).FirstOrDefaultAsync(cancellationToken);
}
