using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

public record ApproveLeaveRequest([Required] Guid? EmployeeId);

public record ApproveLeaveRequestFormCommand(Guid Id, Guid EmployeeId, Caller Caller)
    : IRequest<Outcome<LeaveRequestFormResponse>>;

public class ApproveLeaveRequestFormHandler(ILeaveRequestService leaveRequests)
    : IRequestHandler<ApproveLeaveRequestFormCommand, Outcome<LeaveRequestFormResponse>>
{
    public Task<Outcome<LeaveRequestFormResponse>> Handle(
        ApproveLeaveRequestFormCommand command, CancellationToken cancellationToken) =>
        leaveRequests.ApproveForLeaveAsync(command.Id, command.EmployeeId, command.Caller, cancellationToken);
}

public class ApproveLeaveRequestFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/leave-request-forms/{id:guid}/approve",
            async Task<Results<Ok<LeaveRequestFormResponse>, ProblemHttpResult>> (
                Guid id, ApproveLeaveRequest request, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
            {
                var command = new ApproveLeaveRequestFormCommand(id, request.EmployeeId!.Value, Caller.From(user));
                var result = await sender.Send(command, ct);
                return result.Value is { } form ? TypedResults.Ok(form) : result.ToProblem();
            })
            .RequireAuthorization();
}
