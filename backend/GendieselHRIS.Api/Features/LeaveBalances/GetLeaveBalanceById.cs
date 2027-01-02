using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveBalances;

public record GetLeaveBalanceByIdQuery(Guid Id, Caller Caller) : IRequest<LeaveBalanceResponse?>;

public class GetLeaveBalanceByIdHandler(AppDbContext db)
    : IRequestHandler<GetLeaveBalanceByIdQuery, LeaveBalanceResponse?>
{
    public async Task<LeaveBalanceResponse?> Handle(
        GetLeaveBalanceByIdQuery request, CancellationToken cancellationToken)
    {
        var query = db.LeaveBalances.AsNoTracking().Where(b => b.Id == request.Id);
        if (!request.Caller.ManagesAll)
        {
            var own = await request.Caller.EmployeeIdAsync(db, cancellationToken);
            query = query.Where(b => b.EmployeeId == own);
        }

        return await query.Select(LeaveBalanceResponse.Projection).FirstOrDefaultAsync(cancellationToken);
    }
}

public class GetLeaveBalanceByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-balances/{id:guid}",
            async Task<Results<Ok<LeaveBalanceResponse>, NotFound>> (
                Guid id, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetLeaveBalanceByIdQuery(id, Caller.From(user)), ct) is { } balance
                    ? TypedResults.Ok(balance)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
