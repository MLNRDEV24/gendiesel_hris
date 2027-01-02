using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

public record UpdateEmployeeRequest(
    string EmployeeNumber,
    string FirstName,
    string LastName,
    string Email,
    string PhoneNumber,
    DateOnly? HireDate,
    Guid? DepartmentId,
    Guid? PositionId,
    [Required] bool? IsActive,
    Guid? ManagerId = null)
    : EmployeeDetails(EmployeeNumber, FirstName, LastName, Email, PhoneNumber, HireDate, DepartmentId, PositionId,
        ManagerId);

public record UpdateEmployeeCommand(Guid Id, UpdateEmployeeRequest Request) : IRequest<SaveEmployeeResult>;

public class UpdateEmployeeHandler(AppDbContext db) : IRequestHandler<UpdateEmployeeCommand, SaveEmployeeResult>
{
    public async Task<SaveEmployeeResult> Handle(UpdateEmployeeCommand command, CancellationToken cancellationToken)
    {
        var employee = await db.Employees.FindAsync([command.Id], cancellationToken);
        if (employee is null)
            return new(null, SaveError.NotFound);

        var error = await db.CheckAsync(command.Request, employee, cancellationToken);
        if (error != SaveError.None)
            return new(null, error);

        command.Request.ApplyTo(employee);
        employee.IsActive = command.Request.IsActive!.Value;
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsDuplicateEmail())
        {
            return new(null, SaveError.DuplicateEmail);
        }

        return new(await db.GetResponseAsync(employee.Id, cancellationToken));
    }
}

public class UpdateEmployeeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPut("/api/employees/{id:guid}",
            async Task<Results<Ok<EmployeeResponse>, NotFound, ProblemHttpResult>> (
                Guid id, UpdateEmployeeRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new UpdateEmployeeCommand(id, request), ct);
                if (result.Error == SaveError.NotFound)
                    return TypedResults.NotFound();

                return result.Employee is { } employee
                    ? TypedResults.Ok(employee)
                    : EmployeeProblems.From(result.Error);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
