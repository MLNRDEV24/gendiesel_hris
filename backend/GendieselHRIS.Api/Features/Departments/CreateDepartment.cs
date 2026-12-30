using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Departments;

/// <summary>Returns null when another department already has the name.</summary>
public record CreateDepartmentCommand(
    [Required, MaxLength(100)] string Name,
    [MaxLength(500)] string? Description) : IRequest<DepartmentResponse?>;

public class CreateDepartmentHandler(AppDbContext db)
    : IRequestHandler<CreateDepartmentCommand, DepartmentResponse?>
{
    public async Task<DepartmentResponse?> Handle(CreateDepartmentCommand request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await db.Departments.AnyAsync(d => d.Name == name, cancellationToken))
            return null;

        var department = new Department { Name = name, Description = request.Description?.Trim() };
        db.Departments.Add(department);
        await db.SaveChangesAsync(cancellationToken);

        return DepartmentResponse.From(department);
    }
}

public class CreateDepartmentEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/departments",
            async Task<Results<Created<DepartmentResponse>, ProblemHttpResult>> (
                CreateDepartmentCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct) is { } department
                    ? TypedResults.Created($"/api/departments/{department.Id}", department)
                    : TypedResults.Problem("A department with that name already exists.",
                        statusCode: StatusCodes.Status409Conflict))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
