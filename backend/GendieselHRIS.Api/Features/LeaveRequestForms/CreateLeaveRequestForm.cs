using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

/// <summary>Admins and HR may file for any employee and set the status. Anyone else files for themselves.</summary>
public record CreateLeaveRequestFormRequest(
    Guid? EmployeeId,
    [Required] Guid? LeaveTypeId,
    [AllowedValues(LeaveStatus.Pending, LeaveStatus.Approved, LeaveStatus.Rejected, null)] string? Status,
    [MaxLength(1000)] string? Notes,
    [Required, MaxLength(366)] List<LeaveDateInput> Dates);

public record CreateLeaveRequestFormCommand(CreateLeaveRequestFormRequest Request, Caller Caller)
    : IRequest<Outcome<LeaveRequestFormResponse>>;

public class CreateLeaveRequestFormHandler(ILeaveRequestService leaveRequests)
    : IRequestHandler<CreateLeaveRequestFormCommand, Outcome<LeaveRequestFormResponse>>
{
    public Task<Outcome<LeaveRequestFormResponse>> Handle(
        CreateLeaveRequestFormCommand command, CancellationToken cancellationToken) =>
        leaveRequests.ApplyForLeaveAsync(command.Request, command.Caller, cancellationToken);
}

public class CreateLeaveRequestFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/leave-request-forms",
            async Task<Results<Created<LeaveRequestFormResponse>, ProblemHttpResult>> (
                CreateLeaveRequestFormRequest request, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new CreateLeaveRequestFormCommand(request, Caller.From(user)), ct);
                return result.Value is { } form
                    ? TypedResults.Created($"/api/leave-request-forms/{form.Id}", form)
                    : result.ToProblem();
            })
            .RequireAuthorization();
}
