using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record GetManpowerFormByIdQuery(Guid Id) : IRequest<ManpowerFormResponse?>;

public class GetManpowerFormByIdHandler(AppDbContext db)
    : IRequestHandler<GetManpowerFormByIdQuery, ManpowerFormResponse?>
{
    public Task<ManpowerFormResponse?> Handle(GetManpowerFormByIdQuery request, CancellationToken cancellationToken) =>
        db.ManpowerForms.AsNoTracking()
            .Where(f => f.Id == request.Id)
            .Select(ManpowerFormResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetManpowerFormByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/manpower-forms/{id:guid}",
            async Task<Results<Ok<ManpowerFormResponse>, NotFound>> (
                Guid id, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetManpowerFormByIdQuery(id), ct) is { } form
                    ? TypedResults.Ok(form.For(user))
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.ManpowerForms));
}
