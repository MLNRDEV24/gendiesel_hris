using GendieselHRIS.Api.Common.Persistence;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Common.Auth;

public static class EmployeeSignInRule
{
    /// <summary>
    /// A deactivated employee may not sign in. Admins are exempt, so that editing employee records
    /// cannot lock the administrators out.
    /// </summary>
    public static async Task<bool> IsBlockedByEmployeeRecordAsync(
        this AppDbContext db, Guid userId, IEnumerable<string> roles, CancellationToken cancellationToken) =>
        !roles.Contains(Roles.Admin)
        && await db.Employees.AnyAsync(e => e.UserId == userId && !e.IsActive, cancellationToken);
}
