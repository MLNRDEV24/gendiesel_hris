using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveBalances;

public record CreateLeaveBalanceCommand(
    [Required] Guid? EmployeeId,
    [Required] Guid? LeaveTypeId,
    [Required, Range(0, LeaveBalanceResponse.MaxBalance)] decimal? AvailableBalance)
    : IRequest<Outcome<LeaveBalanceResponse>>;

public class CreateLeaveBalanceHandler(AppDbContext db)
    : IRequestHandler<CreateLeaveBalanceCommand, Outcome<LeaveBalanceResponse>>
{
    public async Task<Outcome<LeaveBalanceResponse>> Handle(
        CreateLeaveBalanceCommand request, CancellationToken cancellationToken)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == request.EmployeeId && e.IsActive, cancellationToken))
            return Outcome<LeaveBalanceResponse>.Invalid("Choose an active employee.");
        if (!await db.LeaveTypes.AnyAsync(t => t.Id == request.LeaveTypeId && t.IsActive, cancellationToken))
            return Outcome<LeaveBalanceResponse>.Invalid("Choose an active leave type.");
        if (await db.LeaveBalances.AnyAsync(
                b => b.EmployeeId == request.EmployeeId && b.LeaveTypeId == request.LeaveTypeId, cancellationToken))
            return Outcome<LeaveBalanceResponse>.Conflict("That employee already has a balance for this leave type.");

        var balance = new LeaveBalance
        {
            EmployeeId = request.EmployeeId!.Value,
            LeaveTypeId = request.LeaveTypeId!.Value,
            AvailableBalance = request.AvailableBalance!.Value
        };
        db.LeaveBalances.Add(balance);
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetSavedBalanceAsync(balance.Id, cancellationToken));
    }
}

public class CreateLeaveBalanceEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/leave-balances",
            async Task<Results<Created<LeaveBalanceResponse>, ProblemHttpResult>> (
                CreateLeaveBalanceCommand command, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(command, ct);
                return result.Value is { } balance
                    ? TypedResults.Created($"/api/leave-balances/{balance.Id}", balance)
                    : result.ToProblem();
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
