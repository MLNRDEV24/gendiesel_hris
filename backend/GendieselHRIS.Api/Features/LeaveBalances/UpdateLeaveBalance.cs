using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveBalances;

public record UpdateLeaveBalanceRequest(
    [Required] Guid? EmployeeId,
    [Required] Guid? LeaveTypeId,
    [Required, Range(0, LeaveBalanceResponse.MaxBalance)] decimal? AvailableBalance,
    [Required] bool? IsActive);

public record UpdateLeaveBalanceCommand(Guid Id, UpdateLeaveBalanceRequest Request)
    : IRequest<Outcome<LeaveBalanceResponse>>;

public class UpdateLeaveBalanceHandler(AppDbContext db)
    : IRequestHandler<UpdateLeaveBalanceCommand, Outcome<LeaveBalanceResponse>>
{
    public async Task<Outcome<LeaveBalanceResponse>> Handle(
        UpdateLeaveBalanceCommand command, CancellationToken cancellationToken)
    {
        var balance = await db.LeaveBalances.FindAsync([command.Id], cancellationToken);
        if (balance is null)
            return Outcome<LeaveBalanceResponse>.Missing();

        var request = command.Request;
        // An employee or leave type deactivated since may stay, but cannot be newly chosen.
        if (request.EmployeeId != balance.EmployeeId
            && !await db.Employees.AnyAsync(e => e.Id == request.EmployeeId && e.IsActive, cancellationToken))
            return Outcome<LeaveBalanceResponse>.Invalid("Choose an active employee.");
        if (request.LeaveTypeId != balance.LeaveTypeId
            && !await db.LeaveTypes.AnyAsync(t => t.Id == request.LeaveTypeId && t.IsActive, cancellationToken))
            return Outcome<LeaveBalanceResponse>.Invalid("Choose an active leave type.");
        if (await db.LeaveBalances.AnyAsync(
                b => b.Id != balance.Id && b.EmployeeId == request.EmployeeId && b.LeaveTypeId == request.LeaveTypeId,
                cancellationToken))
            return Outcome<LeaveBalanceResponse>.Conflict("That employee already has a balance for this leave type.");

        balance.EmployeeId = request.EmployeeId!.Value;
        balance.LeaveTypeId = request.LeaveTypeId!.Value;
        balance.AvailableBalance = request.AvailableBalance!.Value;
        balance.IsActive = request.IsActive!.Value;
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetSavedBalanceAsync(balance.Id, cancellationToken));
    }
}

public class UpdateLeaveBalanceEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/leave-balances/{id:guid}",
            async Task<Results<Ok<LeaveBalanceResponse>, ProblemHttpResult>> (
                Guid id, UpdateLeaveBalanceRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new UpdateLeaveBalanceCommand(id, request), ct);
                return result.Value is { } balance ? TypedResults.Ok(balance) : result.ToProblem();
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
