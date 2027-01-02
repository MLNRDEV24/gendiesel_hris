using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

public record GetLeaveRequestFormByIdQuery(Guid Id, Caller Caller) : IRequest<LeaveRequestFormResponse?>;

public class GetLeaveRequestFormByIdHandler(AppDbContext db)
    : IRequestHandler<GetLeaveRequestFormByIdQuery, LeaveRequestFormResponse?>
{
    public async Task<LeaveRequestFormResponse?> Handle(
        GetLeaveRequestFormByIdQuery request, CancellationToken cancellationToken)
    {
        var query = db.LeaveRequestForms.AsNoTracking().Where(f => f.Id == request.Id);
        if (!request.Caller.ManagesAll)
        {
            var own = await request.Caller.EmployeeIdAsync(db, cancellationToken) ?? Guid.Empty;
            query = query.Where(f => f.EmployeeId == own || f.Employee.ManagerId == own);
        }

        return await query.Select(LeaveRequestFormResponse.Projection).FirstOrDefaultAsync(cancellationToken);
    }
}

public class GetLeaveRequestFormByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/leave-request-forms/{id:guid}",
            async Task<Results<Ok<LeaveRequestFormResponse>, NotFound>> (
                Guid id, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetLeaveRequestFormByIdQuery(id, Caller.From(user)), ct) is { } form
                    ? TypedResults.Ok(form)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
