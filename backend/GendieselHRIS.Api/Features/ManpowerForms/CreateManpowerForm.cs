using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.ManpowerForms;

/// <summary>New forms always start as Pending.</summary>
public record CreateManpowerFormCommand(
    [Required, MaxLength(150)] string JobTitle,
    [MaxLength(2000)] string? Description) : IRequest<ManpowerFormResponse>;

/// <summary>Published after a form is submitted, for other slices to react to.</summary>
public record ManpowerFormSubmitted(Guid FormId, string JobTitle) : INotification;

public class CreateManpowerFormHandler(AppDbContext db, IPublisher publisher)
    : IRequestHandler<CreateManpowerFormCommand, ManpowerFormResponse>
{
    public async Task<ManpowerFormResponse> Handle(
        CreateManpowerFormCommand request, CancellationToken cancellationToken)
    {
        var form = new ManpowerForm
        {
            JobTitle = request.JobTitle.Trim(),
            Description = request.Description?.Trim()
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
                CreateManpowerFormCommand command, ISender sender, CancellationToken ct) =>
            {
                var form = await sender.Send(command, ct);
                return TypedResults.Created($"/api/manpower-forms/{form.Id}", form);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.ManpowerForms));
}
