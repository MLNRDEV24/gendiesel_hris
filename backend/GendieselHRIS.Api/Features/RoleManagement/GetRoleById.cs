using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.RoleManagement;

public record GetRoleByIdQuery(Guid Id) : IRequest<RoleResponse?>;

public class GetRoleByIdHandler(AppDbContext db) : IRequestHandler<GetRoleByIdQuery, RoleResponse?>
{
    public Task<RoleResponse?> Handle(GetRoleByIdQuery request, CancellationToken cancellationToken) =>
        db.Roles.AsNoTracking()
            .Where(r => r.Id == request.Id)
            .Select(RoleResponse.Projection)
            .SingleOrDefaultAsync(cancellationToken);
}

public class GetRoleByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/roles/{id:guid}",
            async Task<Results<Ok<RoleResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetRoleByIdQuery(id), ct) is { } role
                    ? TypedResults.Ok(role)
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
