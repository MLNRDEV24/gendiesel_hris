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

        form.EmployeeId = employeeId;
        form.LeaveTypeId = request.LeaveTypeId!.Value;
        form.Notes = request.Notes?.Trim();
        if (caller.ManagesAll)
        {
            form.Status = request.Status ?? form.Status;
            form.IsActive = request.IsActive ?? form.IsActive;
        }
        SetDates(form, request.Dates, caller.ManagesAll);
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetSavedRequestAsync(form.Id, cancellationToken));
    }

    /// <summary>A date taken off is kept as inactive, and comes back if it is listed again.</summary>
    private static void SetDates(LeaveRequestForm form, List<LeaveDateInput> inputs, bool takeStatus)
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
                date.Status = input.Status ?? date.Status;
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
