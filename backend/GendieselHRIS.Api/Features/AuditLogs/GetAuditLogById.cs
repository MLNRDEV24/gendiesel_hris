using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.AuditLogs;

public record GetAuditLogByIdQuery(Guid Id) : IRequest<AuditLogResponse?>;

public class GetAuditLogByIdHandler(AppDbContext db) : IRequestHandler<GetAuditLogByIdQuery, AuditLogResponse?>
{
    public Task<AuditLogResponse?> Handle(GetAuditLogByIdQuery request, CancellationToken cancellationToken) =>
        db.AuditLogs.AsNoTracking()
            .Where(a => a.Id == request.Id)
            .Select(AuditLogResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetAuditLogByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/audit-logs/{id:guid}",
            async Task<Results<Ok<AuditLogResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetAuditLogByIdQuery(id), ct) is { } log
                    ? TypedResults.Ok(log)
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
