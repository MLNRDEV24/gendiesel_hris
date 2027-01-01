using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveTypes;

public record GetLeaveTypeByIdQuery(Guid Id) : IRequest<LeaveTypeResponse?>;

public class GetLeaveTypeByIdHandler(AppDbContext db)
    : IRequestHandler<GetLeaveTypeByIdQuery, LeaveTypeResponse?>
{
    public Task<LeaveTypeResponse?> Handle(GetLeaveTypeByIdQuery request, CancellationToken cancellationToken) =>
        db.LeaveTypes.AsNoTracking()
            .Where(l => l.Id == request.Id)
            .Select(LeaveTypeResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetLeaveTypeByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-types/{id:guid}",
            async Task<Results<Ok<LeaveTypeResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetLeaveTypeByIdQuery(id), ct) is { } leaveType
                    ? TypedResults.Ok(leaveType)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
