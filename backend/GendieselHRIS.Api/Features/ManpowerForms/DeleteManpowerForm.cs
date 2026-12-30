using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.ManpowerForms;

/// <summary>Soft delete: the form is kept and marked inactive. Returns false when not found.</summary>
public record DeleteManpowerFormCommand(Guid Id) : IRequest<bool>;

public class DeleteManpowerFormHandler(AppDbContext db) : IRequestHandler<DeleteManpowerFormCommand, bool>
{
    public async Task<bool> Handle(DeleteManpowerFormCommand request, CancellationToken cancellationToken)
    {
        var form = await db.ManpowerForms.FindAsync([request.Id], cancellationToken);
        if (form is null)
            return false;

        form.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public class DeleteManpowerFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapDelete("/api/manpower-forms/{id:guid}",
            async Task<Results<NoContent, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new DeleteManpowerFormCommand(id), ct)
                    ? TypedResults.NoContent()
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
