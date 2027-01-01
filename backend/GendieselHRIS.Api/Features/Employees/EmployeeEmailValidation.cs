using GendieselHRIS.Api.Common.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace GendieselHRIS.Api.Features.Employees;

/// <summary>No two employees, active or not, may share an email.</summary>
public static class EmployeeEmailValidation
{
    /// <summary>
    /// True when another employee has the email. Spaces around it are ignored here, and letter case
    /// by the column's collation.
    /// </summary>
    /// <param name="employeeId">The employee being updated, or null when creating.</param>
    public static Task<bool> IsEmployeeEmailTakenAsync(
        this AppDbContext db, string email, Guid? employeeId, CancellationToken cancellationToken)
    {
        var trimmed = email.Trim();
        var id = employeeId ?? Guid.Empty;
        return db.Employees.AnyAsync(e => e.Id != id && e.Email == trimmed, cancellationToken);
    }

    /// <summary>
    /// True when the database's unique index refused the email: two requests can both pass the check
    /// above before either has saved.
    /// </summary>
    public static bool IsDuplicateEmail(this DbUpdateException exception) =>
        exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: "IX_Employees_Email"
        };
}
