using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveTypes;

/// <summary>Soft delete: the row is kept and marked inactive. Returns false when not found.</summary>
public record DeleteLeaveTypeCommand(Guid Id) : IRequest<bool>;

public class DeleteLeaveTypeHandler(AppDbContext db) : IRequestHandler<DeleteLeaveTypeCommand, bool>
{
    public async Task<bool> Handle(DeleteLeaveTypeCommand request, CancellationToken cancellationToken)
    {
        var leaveType = await db.LeaveTypes.FindAsync([request.Id], cancellationToken);
        if (leaveType is null)
            return false;

        leaveType.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public class DeleteLeaveTypeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/leave-types/{id:guid}",
            async Task<Results<NoContent, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeleteLeaveTypeCommand(id), ct)
                    ? TypedResults.NoContent()
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
