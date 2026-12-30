using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Features.Employees;

public record CreateEmployeeCommand(EmployeeDetails Details) : IRequest<SaveEmployeeResult>;

public class CreateEmployeeHandler(AppDbContext db) : IRequestHandler<CreateEmployeeCommand, SaveEmployeeResult>
{
    public async Task<SaveEmployeeResult> Handle(CreateEmployeeCommand request, CancellationToken cancellationToken)
    {
        var error = await db.CheckAsync(request.Details, existing: null, cancellationToken);
        if (error != SaveError.None)
            return new(null, error);

        var employee = new Employee();
        request.Details.ApplyTo(employee);
        db.Employees.Add(employee);
        await db.SaveChangesAsync(cancellationToken);

        return new(await db.GetResponseAsync(employee.Id, cancellationToken));
    }
}

public class CreateEmployeeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/employees",
            async Task<Results<Created<EmployeeResponse>, ProblemHttpResult>> (
                EmployeeDetails details, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(new CreateEmployeeCommand(details), ct);
                return result.Employee is { } employee
                    ? TypedResults.Created($"/api/employees/{employee.Id}", employee)
                    : EmployeeProblems.From(result.Error);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
