using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveBalances;

/// <summary>Soft delete: the balance is kept and marked inactive. Returns false when not found.</summary>
public record DeleteLeaveBalanceCommand(Guid Id) : IRequest<bool>;

public class DeleteLeaveBalanceHandler(AppDbContext db) : IRequestHandler<DeleteLeaveBalanceCommand, bool>
{
    public async Task<bool> Handle(DeleteLeaveBalanceCommand request, CancellationToken cancellationToken)
    {
        var balance = await db.LeaveBalances.FindAsync([request.Id], cancellationToken);
        if (balance is null)
            return false;

        balance.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public class DeleteLeaveBalanceEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/leave-balances/{id:guid}",
            async Task<Results<NoContent, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeleteLeaveBalanceCommand(id), ct)
                    ? TypedResults.NoContent()
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
