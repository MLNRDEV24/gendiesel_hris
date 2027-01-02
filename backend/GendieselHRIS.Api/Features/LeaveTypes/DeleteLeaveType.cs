using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveTypes;

/// <summary>
/// Soft delete: the row is kept and marked inactive. An unpaid type is leave without pay (LWOP) and
/// cannot be deleted.
/// </summary>
public record DeleteLeaveTypeCommand(Guid Id) : IRequest<Outcome<LeaveType>>;

public class DeleteLeaveTypeHandler(AppDbContext db)
    : IRequestHandler<DeleteLeaveTypeCommand, Outcome<LeaveType>>
{
    public async Task<Outcome<LeaveType>> Handle(DeleteLeaveTypeCommand request, CancellationToken cancellationToken)
    {
        var leaveType = await db.LeaveTypes.FindAsync([request.Id], cancellationToken);
        if (leaveType is null)
            return Outcome<LeaveType>.Missing();
        if (!leaveType.IsPaid)
            return Outcome<LeaveType>.Conflict("Leave without pay cannot be deleted.");

        leaveType.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return new(leaveType);
    }
}

public class DeleteLeaveTypeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/leave-types/{id:guid}",
            async Task<Results<NoContent, ProblemHttpResult>> (Guid id, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new DeleteLeaveTypeCommand(id), ct);
                return result.Value is null ? result.ToProblem() : TypedResults.NoContent();
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
