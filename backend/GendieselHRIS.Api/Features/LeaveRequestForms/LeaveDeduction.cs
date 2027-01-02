using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

/// <summary>
/// Takes approved leave off the balance. Each approved date costs one day of a paid leave type; a date
/// the balance cannot cover, and any date of an unpaid type, is leave without pay (LWOP). LWOP is a
/// payroll record, so it can never be removed afterwards.
/// </summary>
public static class LeaveDeduction
{
    public const string LwopLocked = "This request has leave without pay on it, which cannot be removed.";

    /// <summary>
    /// Holds the request until the transaction ends, so that two people changing it at once cannot take
    /// the same days off twice. Call it before loading the request.
    /// </summary>
    public static Task LockRequestAsync(this AppDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM "LeaveRequestForms" WHERE "Id" = {id} FOR UPDATE""", cancellationToken);

    /// <summary>
    /// Brings the balances in line with the request: takes off newly approved days, and gives back days
    /// that are no longer approved. Returns why it cannot, or null. Must run inside a transaction, and
    /// the caller saves afterwards.
    /// </summary>
    public static async Task<string?> SettleAsync(
        this AppDbContext db, LeaveRequestForm form, CancellationToken cancellationToken)
    {
        var approved = form.IsActive && form.Status == LeaveStatus.Approved;
        var paid = await db.LeaveTypes.Where(t => t.Id == form.LeaveTypeId)
            .Select(t => t.IsPaid)
            .SingleAsync(cancellationToken);
        var balance = await db.LeaveBalances.AsNoTracking()
            .Where(b => b.EmployeeId == form.EmployeeId && b.LeaveTypeId == form.LeaveTypeId)
            .Select(b => new { b.Id, b.IsActive })
            .FirstOrDefaultAsync(cancellationToken);

        foreach (var date in form.Dates.OrderBy(d => d.Date))
        {
            var taken = approved && date.IsActive && date.Status == LeaveStatus.Approved;
            if (date.ChargedBalanceId is { } charged)
            {
                if (taken && charged == balance?.Id)
                    continue;
                await db.AddDaysAsync(charged, 1, cancellationToken);
                date.ChargedBalanceId = null;
            }

            if (!taken || date.IsUnpaid)
                continue;
            if (!paid)
            {
                date.IsUnpaid = true;
                continue;
            }

            // Without a balance nothing says how many days there are, so it is not assumed to be none.
            if (balance is not { IsActive: true })
                return "This employee has no balance for this leave type. Ask HR to add it under Leave balances.";

            if (await db.AddDaysAsync(balance.Id, -1, cancellationToken))
                date.ChargedBalanceId = balance.Id;
            else
                date.IsUnpaid = true;
        }

        return null;
    }

    /// <summary>
    /// Changes a balance in the database itself, so that two approvals at once cannot spend the same day.
    /// False when there is not enough left to take.
    /// </summary>
    private static async Task<bool> AddDaysAsync(
        this AppDbContext db, Guid balanceId, decimal days, CancellationToken cancellationToken) =>
        await db.LeaveBalances
            .Where(b => b.Id == balanceId && b.AvailableBalance + days >= 0)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(b => b.AvailableBalance, b => b.AvailableBalance + days)
                    // This goes around SaveChanges, which would otherwise set the date.
                    .SetProperty(b => b.DateUpdated, DateTime.UtcNow),
                cancellationToken) == 1;
}
