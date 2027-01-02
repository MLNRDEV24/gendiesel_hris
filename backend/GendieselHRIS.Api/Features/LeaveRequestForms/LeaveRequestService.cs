using System.Globalization;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Features.Notifications;
using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

public interface ILeaveRequestService
{
    /// <summary>Files a leave request with its dates, and tells the employee's manager.</summary>
    Task<Outcome<LeaveRequestFormResponse>> ApplyForLeaveAsync(
        CreateLeaveRequestFormRequest request, Caller caller, CancellationToken cancellationToken);

    /// <summary>
    /// Approves an employee's pending request. Only their manager, an admin or HR may.
    /// </summary>
    Task<Outcome<LeaveRequestFormResponse>> ApproveForLeaveAsync(
        Guid id, Guid employeeId, Caller caller, CancellationToken cancellationToken);
}

public class LeaveRequestService(AppDbContext db, IHubContext<NotificationHub, INotificationClient> hub)
    : ILeaveRequestService
{
    public async Task<Outcome<LeaveRequestFormResponse>> ApplyForLeaveAsync(
        CreateLeaveRequestFormRequest request, Caller caller, CancellationToken cancellationToken)
    {
        var employeeId = caller.ManagesAll ? request.EmployeeId : await caller.EmployeeIdAsync(db, cancellationToken);
        var employee = await db.Employees.AsNoTracking()
            .Where(e => e.Id == employeeId && e.IsActive)
            .Select(e => new
            {
                e.Id,
                Name = e.FirstName + " " + e.LastName,
                e.ManagerId,
                ManagerUserId = e.Manager == null ? null : e.Manager.UserId
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (employee is null)
            return Outcome<LeaveRequestFormResponse>.Invalid(caller.ManagesAll
                ? "Choose an active employee."
                : "Your account has no employee record. Ask HR to link it.");

        var leaveType = await db.LeaveTypes.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == request.LeaveTypeId && t.IsActive, cancellationToken);
        if (leaveType is null)
            return Outcome<LeaveRequestFormResponse>.Invalid("Choose an active leave type.");
        if (LeaveDateRules.Problem(request.Dates) is { } problem)
            return Outcome<LeaveRequestFormResponse>.Invalid(problem);

        // The request, its dates and the notification are all saved, or none of them are.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var status = (caller.ManagesAll ? request.Status : null) ?? LeaveStatus.Pending;
        var form = new LeaveRequestForm
        {
            EmployeeId = employee.Id,
            LeaveTypeId = leaveType.Id,
            Status = status,
            Notes = request.Notes?.Trim(),
            // Philippine time, which is always eight hours ahead of UTC.
            DateFiled = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8))
        };
        db.LeaveRequestForms.Add(form);
        await db.SaveChangesAsync(cancellationToken);

        // The form now has its id, which each of its dates records.
        db.LeaveDates.AddRange(request.Dates.Select(d => new LeaveDate
        {
            LeaveRequestFormId = form.Id,
            Date = d.Date!.Value,
            Status = (caller.ManagesAll ? d.Status : null) ?? status,
            Notes = d.Notes?.Trim()
        }));

        if (employee.ManagerId is { } managerId)
        {
            var first = request.Dates.Min(d => d.Date!.Value).ToString("d MMM yyyy", CultureInfo.InvariantCulture);
            var days = request.Dates.Count == 1 ? $"on {first}" : $"for {request.Dates.Count} days from {first}";
            db.Notifications.Add(new Notification
            {
                EmployeeId = managerId,
                LeaveRequestFormId = form.Id,
                Message = $"{employee.Name} filed for {leaveType.Title} {days}."
            });
        }

        if (await db.SettleAsync(form, cancellationToken) is { } refused)
            return Outcome<LeaveRequestFormResponse>.Conflict(refused);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        // A manager who is signed in sees it at once; otherwise it waits for them.
        if (employee.ManagerUserId is { } managerUserId)
            await hub.Clients.User(managerUserId.ToString()).NotificationSaved();

        return new(await db.GetSavedRequestAsync(form.Id, cancellationToken));
    }

    public async Task<Outcome<LeaveRequestFormResponse>> ApproveForLeaveAsync(
        Guid id, Guid employeeId, Caller caller, CancellationToken cancellationToken)
    {
        var employee = await db.Employees.AsNoTracking()
            .Where(e => e.Id == employeeId)
            .Select(e => new { e.IsActive, e.ManagerId })
            .FirstOrDefaultAsync(cancellationToken);
        // Checked first, so that nobody else learns anything about the employee or their leave.
        if (!caller.ManagesAll
            && (employee?.ManagerId is null
                || employee.ManagerId != await caller.EmployeeIdAsync(db, cancellationToken)))
            return Outcome<LeaveRequestFormResponse>.Forbidden("Only the employee's manager can approve this.");
        if (employee is not { IsActive: true })
            return Outcome<LeaveRequestFormResponse>.Invalid("That employee is not active.");

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.LockRequestAsync(id, cancellationToken);
        var form = await db.LeaveRequestForms.Include(f => f.Dates)
            .FirstOrDefaultAsync(f => f.Id == id && f.EmployeeId == employeeId && f.IsActive, cancellationToken);
        if (form is null)
            return Outcome<LeaveRequestFormResponse>.Missing();
        if (form.Status != LeaveStatus.Pending)
            return Outcome<LeaveRequestFormResponse>.Conflict($"This request is already {form.Status.ToLowerInvariant()}.");

        form.Status = LeaveStatus.Approved;
        // A date already rejected on its own stays rejected.
        foreach (var date in form.Dates.Where(d => d.IsActive && d.Status == LeaveStatus.Pending))
            date.Status = LeaveStatus.Approved;
        if (await db.SettleAsync(form, cancellationToken) is { } refused)
            return Outcome<LeaveRequestFormResponse>.Conflict(refused);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new(await db.GetSavedRequestAsync(form.Id, cancellationToken));
    }
}
