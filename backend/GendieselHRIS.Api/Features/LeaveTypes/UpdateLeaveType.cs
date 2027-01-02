using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveTypes;

public record UpdateLeaveTypeRequest(
    [Required, MaxLength(100)] string Title,
    [Required] bool? IsPaid,
    [Required] bool? IsActive);

public record UpdateLeaveTypeCommand(Guid Id, string Title, bool IsPaid, bool IsActive)
    : IRequest<UpdateLeaveTypeResult>;

public record UpdateLeaveTypeResult(LeaveTypeResponse? LeaveType, string? Conflict = null);

public class UpdateLeaveTypeHandler(AppDbContext db)
    : IRequestHandler<UpdateLeaveTypeCommand, UpdateLeaveTypeResult>
{
    public async Task<UpdateLeaveTypeResult> Handle(UpdateLeaveTypeCommand request, CancellationToken cancellationToken)
    {
        var leaveType = await db.LeaveTypes.FindAsync([request.Id], cancellationToken);
        if (leaveType is null)
            return new(null);

        var title = request.Title.Trim();
        if (await db.LeaveTypes.AnyAsync(l => l.Title == title && l.Id != request.Id, cancellationToken))
            return new(null, "A leave type with that title already exists.");

        // Leave without pay cannot be deleted, nor turned into paid leave once someone has asked for it.
        if (!leaveType.IsPaid && !request.IsPaid
            ? leaveType.IsActive && !request.IsActive
            : !leaveType.IsPaid && (!request.IsActive
                || await db.LeaveRequestForms.AnyAsync(f => f.LeaveTypeId == leaveType.Id, cancellationToken)))
            return new(null, "Leave without pay cannot be deleted or changed to paid once it is in use.");

        leaveType.Title = title;
        leaveType.IsPaid = request.IsPaid;
        leaveType.IsActive = request.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return new(LeaveTypeResponse.From(leaveType));
    }
}

public class UpdateLeaveTypeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/leave-types/{id:guid}",
            async Task<Results<Ok<LeaveTypeResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdateLeaveTypeRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new UpdateLeaveTypeCommand(id, request.Title, request.IsPaid!.Value, request.IsActive!.Value), ct);

                if (result.Conflict is { } conflict)
                    return TypedResults.Problem(conflict, statusCode: StatusCodes.Status409Conflict);

                return result.LeaveType is null ? TypedResults.NotFound() : TypedResults.Ok(result.LeaveType);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
