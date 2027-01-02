using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

/// <summary>The sign-in account to create along with the employee.</summary>
public record NewAccount(string? Password, Guid? RoleId);

public record CreateEmployeeRequest(
    string EmployeeNumber,
    string FirstName,
    string LastName,
    string Email,
    string PhoneNumber,
    DateOnly? HireDate,
    Guid? DepartmentId,
    Guid? PositionId,
    NewAccount? Account = null,
    Guid? ManagerId = null)
    : EmployeeDetails(EmployeeNumber, FirstName, LastName, Email, PhoneNumber, HireDate, DepartmentId, PositionId,
        ManagerId);

public record CreateEmployeeCommand(CreateEmployeeRequest Request) : IRequest<CreateEmployeeResult>;

public record CreateEmployeeResult(
    EmployeeResponse? Employee,
    SaveError Error = SaveError.None,
    string? AccountError = null,
    int AccountStatus = StatusCodes.Status400BadRequest);

public class CreateEmployeeHandler(AppDbContext db, UserManager<ApplicationUser> users, ISender sender)
    : IRequestHandler<CreateEmployeeCommand, CreateEmployeeResult>
{
    public async Task<CreateEmployeeResult> Handle(
        CreateEmployeeCommand command, CancellationToken cancellationToken)
    {
        var request = command.Request;
        var error = await db.CheckAsync(request, existing: null, cancellationToken);
        if (error != SaveError.None)
            return new(null, error);

        if (request.Account is not null)
        {
            if (request.Account.RoleId is null)
                return new(null, AccountError: "Choose a role for the account.");
            if (await users.FindByEmailAsync(request.Email.Trim()) is not null)
                return new(null, AccountError:
                    "An account with this email already exists. Leave the account fields empty, "
                    + "then link it from the Employees list.", AccountStatus: StatusCodes.Status409Conflict);
        }

        // The employee and the account are saved together or not at all.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var employee = new Employee();
        request.ApplyTo(employee);
        db.Employees.Add(employee);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.IsDuplicateEmail())
        {
            return new(null, SaveError.DuplicateEmail);
        }

        if (request.Account is { RoleId: { } roleId } account)
        {
            var made = await sender.Send(
                new CreateEmployeeAccountCommand(employee.Id, account.Password, roleId), cancellationToken);
            if (made.Account is null)
                return new(null, AccountError: made.Error, AccountStatus: made.Status);
        }

        await transaction.CommitAsync(cancellationToken);
        return new(await db.GetResponseAsync(employee.Id, cancellationToken));
    }
}

public class CreateEmployeeEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/employees",
            async Task<Results<Created<EmployeeResponse>, ForbidHttpResult, ProblemHttpResult>> (
                CreateEmployeeRequest request, ClaimsPrincipal principal, ISender sender, CancellationToken ct) =>
            {
                // HR adds employees; only an admin hands out accounts.
                if (request.Account is not null && !principal.IsInRole(Roles.Admin))
                    return TypedResults.Forbid();

                var result = await sender.Send(new CreateEmployeeCommand(request), ct);
                if (result.Employee is { } employee)
                    return TypedResults.Created($"/api/employees/{employee.Id}", employee);

                return result.AccountError is { } message
                    ? TypedResults.Problem(message, statusCode: result.AccountStatus)
                    : EmployeeProblems.From(result.Error);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
