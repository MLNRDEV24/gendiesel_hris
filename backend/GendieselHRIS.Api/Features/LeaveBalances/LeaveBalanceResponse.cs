using System.Linq.Expressions;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveBalances;

public record LeaveBalanceResponse(
    Guid Id,
    Guid EmployeeId,
    string EmployeeName,
    Guid LeaveTypeId,
    string LeaveTypeTitle,
    decimal AvailableBalance,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated)
{
    /// <summary>The largest balance the column holds.</summary>
    public const double MaxBalance = 999.99;

    public static readonly Expression<Func<LeaveBalance, LeaveBalanceResponse>> Projection =
        b => new(b.Id, b.EmployeeId, b.Employee.FirstName + " " + b.Employee.LastName, b.LeaveTypeId,
            b.LeaveType.Title, b.AvailableBalance, b.IsActive, b.DateCreated, b.DateUpdated);
}

public static class LeaveBalanceQueries
{
    public static Task<LeaveBalanceResponse> GetSavedBalanceAsync(
        this AppDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.LeaveBalances.AsNoTracking()
            .Where(b => b.Id == id)
            .Select(LeaveBalanceResponse.Projection)
            .SingleAsync(cancellationToken);
}
