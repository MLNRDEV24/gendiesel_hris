using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveTypes;

/// <summary>Returns null when another leave type already has the title.</summary>
public record CreateLeaveTypeCommand(
    [Required, MaxLength(100)] string Title,
    [Required] bool? IsPaid) : IRequest<LeaveTypeResponse?>;

public class CreateLeaveTypeHandler(AppDbContext db)
    : IRequestHandler<CreateLeaveTypeCommand, LeaveTypeResponse?>
{
    public async Task<LeaveTypeResponse?> Handle(CreateLeaveTypeCommand request, CancellationToken cancellationToken)
    {
        var title = request.Title.Trim();
        if (await db.LeaveTypes.AnyAsync(l => l.Title == title, cancellationToken))
            return null;

        var leaveType = new LeaveType { Title = title, IsPaid = request.IsPaid!.Value };
        db.LeaveTypes.Add(leaveType);
        await db.SaveChangesAsync(cancellationToken);

        return LeaveTypeResponse.From(leaveType);
    }
}

public class CreateLeaveTypeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/leave-types",
            async Task<Results<Created<LeaveTypeResponse>, ProblemHttpResult>> (
                CreateLeaveTypeCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } leaveType
                    ? TypedResults.Created($"/api/leave-types/{leaveType.Id}", leaveType)
                    : TypedResults.Problem("A leave type with that title already exists.",
                        statusCode: StatusCodes.Status409Conflict))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
