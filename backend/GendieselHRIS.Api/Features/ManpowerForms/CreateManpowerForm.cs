using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.ManpowerForms;

public record CreateManpowerFormRequest(
    [Required, MaxLength(150)] string JobTitle,
    [MaxLength(2000)] string? Description,
    [Range(0, ManpowerFormResponse.MaxBudget)] decimal? AnnualSalaryBudget);

/// <summary>New forms always start as Pending. A budget from anyone but HR is ignored.</summary>
public record CreateManpowerFormCommand(CreateManpowerFormRequest Request, bool MaySetBudget)
    : IRequest<ManpowerFormResponse>;

/// <summary>Published after a form is submitted, for other slices to react to.</summary>
public record ManpowerFormSubmitted(Guid FormId, string JobTitle) : INotification;

public class CreateManpowerFormHandler(AppDbContext db, IPublisher publisher)
    : IRequestHandler<CreateManpowerFormCommand, ManpowerFormResponse>
{
    public async Task<ManpowerFormResponse> Handle(
        CreateManpowerFormCommand command, CancellationToken cancellationToken)
    {
        var request = command.Request;
        var form = new ManpowerForm
        {
            JobTitle = request.JobTitle.Trim(),
            Description = request.Description?.Trim(),
            AnnualSalaryBudget = command.MaySetBudget ? request.AnnualSalaryBudget : null
        };
        db.ManpowerForms.Add(form);
        await db.SaveChangesAsync(cancellationToken);

        await publisher.Publish(new ManpowerFormSubmitted(form.Id, form.JobTitle), cancellationToken);

        return ManpowerFormResponse.From(form);
    }
}

public class CreateManpowerFormEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/manpower-forms",
            async Task<Created<ManpowerFormResponse>> (
                CreateManpowerFormRequest request, ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
            {
                var command = new CreateManpowerFormCommand(request, user.IsInRole(Roles.HR));
                var form = await sender.Send(command, ct);
                return TypedResults.Created($"/api/manpower-forms/{form.Id}", form.For(user));
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.ManpowerForms));
}
