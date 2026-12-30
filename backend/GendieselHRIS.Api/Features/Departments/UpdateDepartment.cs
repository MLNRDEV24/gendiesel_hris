using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Departments;

public record UpdateDepartmentRequest(
    [Required, MaxLength(100)] string Name,
    [MaxLength(500)] string? Description,
    [Required] bool? IsActive);

public record UpdateDepartmentCommand(Guid Id, string Name, string? Description, bool IsActive)
    : IRequest<UpdateDepartmentResult>;

public record UpdateDepartmentResult(DepartmentResponse? Department, bool NameTaken = false);

public class UpdateDepartmentHandler(AppDbContext db)
    : IRequestHandler<UpdateDepartmentCommand, UpdateDepartmentResult>
{
    public async Task<UpdateDepartmentResult> Handle(UpdateDepartmentCommand request, CancellationToken cancellationToken)
    {
        var department = await db.Departments.FindAsync([request.Id], cancellationToken);
        if (department is null)
            return new(null);

        var name = request.Name.Trim();
        if (await db.Departments.AnyAsync(d => d.Name == name && d.Id != request.Id, cancellationToken))
            return new(null, NameTaken: true);

        department.Name = name;
        department.Description = request.Description?.Trim();
        department.IsActive = request.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return new(DepartmentResponse.From(department));
    }
}

public class UpdateDepartmentEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/departments/{id:guid}",
            async Task<Results<Ok<DepartmentResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdateDepartmentRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new UpdateDepartmentCommand(id, request.Name, request.Description, request.IsActive!.Value), ct);

                if (result.NameTaken)
                    return TypedResults.Problem("A department with that name already exists.",
                        statusCode: StatusCodes.Status409Conflict);

                return result.Department is null ? TypedResults.NotFound() : TypedResults.Ok(result.Department);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
