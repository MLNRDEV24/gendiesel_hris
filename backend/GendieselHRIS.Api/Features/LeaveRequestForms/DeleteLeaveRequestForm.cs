using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

/// <summary>
/// Soft delete: the request is kept and marked inactive. Anyone but an admin or HR may only cancel their
/// own pending request.
/// </summary>
public record DeleteLeaveRequestFormCommand(Guid Id, Caller Caller) : IRequest<Outcome<LeaveRequestForm>>;

public class DeleteLeaveRequestFormHandler(AppDbContext db)
    : IRequestHandler<DeleteLeaveRequestFormCommand, Outcome<LeaveRequestForm>>
{
    public async Task<Outcome<LeaveRequestForm>> Handle(
        DeleteLeaveRequestFormCommand request, CancellationToken cancellationToken)
    {
        var form = await db.LeaveRequestForms.FindAsync([request.Id], cancellationToken);
        if (form is null
            || (!request.Caller.ManagesAll
                && form.EmployeeId != await request.Caller.EmployeeIdAsync(db, cancellationToken)))
            return Outcome<LeaveRequestForm>.Missing();
        if (!request.Caller.ManagesAll && form.Status != LeaveStatus.Pending)
            return Outcome<LeaveRequestForm>.Conflict("Only a pending request can be cancelled.");

        form.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return new(form);
    }
}

public class DeleteLeaveRequestFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/leave-request-forms/{id:guid}",
            async Task<Results<NoContent, ProblemHttpResult>> (
                Guid id, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new DeleteLeaveRequestFormCommand(id, Caller.From(user)), ct);
                return result.Value is null ? result.ToProblem() : TypedResults.NoContent();
            })
            .RequireAuthorization();
}
