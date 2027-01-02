using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record UpdateManpowerFormRequest(
    [Required, MaxLength(150)] string JobTitle,
    [MaxLength(2000)] string? Description,
    // EnumDataType rejects numbers that aren't a defined status.
    [Required, EnumDataType(typeof(ManpowerFormStatus))] ManpowerFormStatus? Status,
    [Required] bool? IsActive,
    [Range(0, ManpowerFormResponse.MaxBudget)] decimal? AnnualSalaryBudget);

/// <summary>Only HR changes the budget: an update from anyone else leaves it as it was.</summary>
public record UpdateManpowerFormCommand(Guid Id, UpdateManpowerFormRequest Request, bool MaySetBudget)
    : IRequest<ManpowerFormResponse?>;

public class UpdateManpowerFormHandler(AppDbContext db)
    : IRequestHandler<UpdateManpowerFormCommand, ManpowerFormResponse?>
{
    public async Task<ManpowerFormResponse?> Handle(
        UpdateManpowerFormCommand command, CancellationToken cancellationToken)
    {
        var form = await db.ManpowerForms.FindAsync([command.Id], cancellationToken);
        if (form is null)
            return null;

        var request = command.Request;
        form.JobTitle = request.JobTitle.Trim();
        form.Description = request.Description?.Trim();
        form.Status = request.Status!.Value;
        form.IsActive = request.IsActive!.Value;
        if (command.MaySetBudget)
            form.AnnualSalaryBudget = request.AnnualSalaryBudget;
        await db.SaveChangesAsync(cancellationToken);

        return ManpowerFormResponse.From(form);
    }
}

public class UpdateManpowerFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/manpower-forms/{id:guid}",
            async Task<Results<Ok<ManpowerFormResponse>, NotFound>> (
                Guid id, UpdateManpowerFormRequest request, ClaimsPrincipal user, ISender sender,
                CancellationToken ct) =>
                await sender.Send(new UpdateManpowerFormCommand(id, request, user.IsInRole(Roles.HR)), ct) is { } form
                    ? TypedResults.Ok(form.For(user))
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.ManpowerForms));
}
