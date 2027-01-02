using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

/// <summary>
/// The dates replace the ones on the request. The employee, status and active flag are only taken from
/// admins and HR; anyone else may change their own request while it is pending.
/// </summary>
public record UpdateLeaveRequestFormRequest(
    Guid? EmployeeId,
    [Required] Guid? LeaveTypeId,
    [AllowedValues(LeaveStatus.Pending, LeaveStatus.Approved, LeaveStatus.Rejected, null)] string? Status,
    [MaxLength(1000)] string? Notes,
    bool? IsActive,
    [Required, MaxLength(366)] List<LeaveDateInput> Dates);

public record UpdateLeaveRequestFormCommand(Guid Id, UpdateLeaveRequestFormRequest Request, Caller Caller)
    : IRequest<Outcome<LeaveRequestFormResponse>>;

public class UpdateLeaveRequestFormHandler(AppDbContext db)
    : IRequestHandler<UpdateLeaveRequestFormCommand, Outcome<LeaveRequestFormResponse>>
{
    public async Task<Outcome<LeaveRequestFormResponse>> Handle(
        UpdateLeaveRequestFormCommand command, CancellationToken cancellationToken)
    {
        var (id, request, caller) = command;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.LockRequestAsync(id, cancellationToken);
        var form = await db.LeaveRequestForms.Include(f => f.Dates)
            .FirstOrDefaultAsync(f => f.Id == id, cancellationToken);
        if (form is null)
            return Outcome<LeaveRequestFormResponse>.Missing();

        if (!caller.ManagesAll)
        {
            // Someone else's request is answered as if it were not there.
            if (form.EmployeeId != await caller.EmployeeIdAsync(db, cancellationToken))
                return Outcome<LeaveRequestFormResponse>.Missing();
            if (form.Status != LeaveStatus.Pending || !form.IsActive)
                return Outcome<LeaveRequestFormResponse>.Conflict("Only a pending request can be changed.");
        }

        var employeeId = (caller.ManagesAll ? request.EmployeeId : null) ?? form.EmployeeId;
        if (employeeId != form.EmployeeId
            && !await db.Employees.AnyAsync(e => e.Id == employeeId && e.IsActive, cancellationToken))
            return Outcome<LeaveRequestFormResponse>.Invalid("Choose an active employee.");
        if (request.LeaveTypeId != form.LeaveTypeId
            && !await db.LeaveTypes.AnyAsync(t => t.Id == request.LeaveTypeId && t.IsActive, cancellationToken))
            return Outcome<LeaveRequestFormResponse>.Invalid("Choose an active leave type.");
        if (LeaveDateRules.Problem(request.Dates) is { } problem)
            return Outcome<LeaveRequestFormResponse>.Invalid(problem);

        if (RemovesLwop(form, request, employeeId, caller.ManagesAll))
            return Outcome<LeaveRequestFormResponse>.Conflict(LeaveDeduction.LwopLocked);

        form.EmployeeId = employeeId;
        form.LeaveTypeId = request.LeaveTypeId!.Value;
        form.Notes = request.Notes?.Trim();
        var newStatus = caller.ManagesAll && request.Status is not null && request.Status != form.Status;
        if (caller.ManagesAll)
        {
            form.Status = request.Status ?? form.Status;
            form.IsActive = request.IsActive ?? form.IsActive;
        }
        SetDates(form, request.Dates, caller.ManagesAll, newStatus);
        if (await db.SettleAsync(form, cancellationToken) is { } refused)
            return Outcome<LeaveRequestFormResponse>.Conflict(refused);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new(await db.GetSavedRequestAsync(form.Id, cancellationToken));
    }

    /// <summary>
    /// Whether the change would take leave without pay off the record: by dropping or un-approving one of
    /// its dates, cancelling or un-approving the request, or moving it to another person or leave type.
    /// </summary>
    private static bool RemovesLwop(
        LeaveRequestForm form, UpdateLeaveRequestFormRequest request, Guid employeeId, bool managesAll)
    {
        var lwop = form.Dates.Where(d => d.IsUnpaid).ToList();
        if (lwop.Count == 0)
            return false;

        return !managesAll
            || employeeId != form.EmployeeId
            || request.LeaveTypeId != form.LeaveTypeId
            || request.Status is not (null or LeaveStatus.Approved)
            || request.IsActive == false
            || lwop.Any(date => !request.Dates.Any(
                input => input.Date == date.Date && input.Status is null or LeaveStatus.Approved));
    }

    /// <summary>
    /// A date taken off is kept as inactive, and comes back if it is listed again. A date sent without a
    /// status follows the request's when that has just changed, or when the date is new or back again.
    /// </summary>
    private static void SetDates(
        LeaveRequestForm form, List<LeaveDateInput> inputs, bool takeStatus, bool newStatus)
    {
        var wanted = inputs.ToDictionary(input => input.Date!.Value);
        foreach (var date in form.Dates)
        {
            if (!wanted.Remove(date.Date, out var input))
            {
                date.IsActive = false;
                continue;
            }

            if (takeStatus)
                date.Status = input.Status ?? (newStatus || !date.IsActive ? form.Status : date.Status);
            else if (!date.IsActive)
                date.Status = LeaveStatus.Pending;
            date.Notes = input.Notes?.Trim();
            date.IsActive = true;
        }

        form.Dates.AddRange(wanted.Values.Select(input => new LeaveDate
        {
            Date = input.Date!.Value,
            Status = (takeStatus ? input.Status : null) ?? form.Status,
            Notes = input.Notes?.Trim()
        }));
    }
}

public class UpdateLeaveRequestFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/leave-request-forms/{id:guid}",
            async Task<Results<Ok<LeaveRequestFormResponse>, ProblemHttpResult>> (
                Guid id, UpdateLeaveRequestFormRequest request, ClaimsPrincipal user, ISender sender,
                CancellationToken ct) =>
            {
                var command = new UpdateLeaveRequestFormCommand(id, request, Caller.From(user));
                var result = await sender.Send(command, ct);
                return result.Value is { } form ? TypedResults.Ok(form) : result.ToProblem();
            })
            .RequireAuthorization();
}
