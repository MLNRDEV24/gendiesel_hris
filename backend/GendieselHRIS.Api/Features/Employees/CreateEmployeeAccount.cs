using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

/// <summary>Password and role are only used when a new account has to be made.</summary>
public record CreateAccountRequest(string? Password, [Required] Guid? RoleId);

public record CreateEmployeeAccountCommand(Guid EmployeeId, string? Password, Guid RoleId)
    : IRequest<AccountResult>;

public record EmployeeAccount(Guid UserId, bool LinkedExisting);

public record AccountResult(EmployeeAccount? Account, int Status = 200, string? Error = null);

/// <summary>Published after an account is created, for other slices to react to.</summary>
public record UserRegistered(Guid UserId, string FullName, string Role) : INotification;

public class CreateEmployeeAccountHandler(
    AppDbContext db, UserManager<ApplicationUser> users, IPublisher publisher)
    : IRequestHandler<CreateEmployeeAccountCommand, AccountResult>
{
    public async Task<AccountResult> Handle(
        CreateEmployeeAccountCommand request, CancellationToken cancellationToken)
    {
        var employee = await db.Employees.FindAsync([request.EmployeeId], cancellationToken);
        if (employee is null)
            return new(null, StatusCodes.Status404NotFound);
        if (!employee.IsActive)
            return new(null, StatusCodes.Status400BadRequest, "Restore the employee before giving them an account.");
        if (employee.UserId is not null)
            return new(null, StatusCodes.Status409Conflict, "This employee already has an account.");

        // An account with the employee's email is theirs: link it, leaving its password and role alone.
        if (await users.FindByEmailAsync(employee.Email) is { } existing)
        {
            if (await db.Employees.AnyAsync(e => e.UserId == existing.Id, cancellationToken))
                return new(null, StatusCodes.Status409Conflict,
                    "The account with this email already belongs to another employee.");

            employee.UserId = existing.Id;
            await db.SaveChangesAsync(cancellationToken);
            return new(new(existing.Id, LinkedExisting: true));
        }

        var role = await db.Roles.AsNoTracking()
            .SingleOrDefaultAsync(r => r.Id == request.RoleId && r.IsActive, cancellationToken);
        if (role is null)
            return new(null, StatusCodes.Status400BadRequest, "Choose an existing, active role.");
        if (string.IsNullOrEmpty(request.Password))
            return new(null, StatusCodes.Status400BadRequest, "Enter a password for the new account.");

        var user = new ApplicationUser
        {
            UserName = employee.Email,
            Email = employee.Email,
            FirstName = employee.FirstName,
            LastName = employee.LastName
        };

        // Creating an employee with an account already has a transaction open; use that one.
        await using var transaction = db.Database.CurrentTransaction is null
            ? await db.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var created = await users.CreateAsync(user, request.Password);
        if (created.Succeeded)
            created = await users.AddToRoleAsync(user, role.Name!);
        if (!created.Succeeded)
            return new(null, StatusCodes.Status400BadRequest,
                string.Join(" ", created.Errors.Select(e => e.Description)));

        employee.UserId = user.Id;
        await db.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
            await transaction.CommitAsync(cancellationToken);

        await publisher.Publish(
            new UserRegistered(user.Id, $"{user.FirstName} {user.LastName}", role.Name!), cancellationToken);

        return new(new(user.Id, LinkedExisting: false), StatusCodes.Status201Created);
    }
}

public class CreateEmployeeAccountEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/employees/{id:guid}/account",
            async Task<Results<Created<EmployeeAccount>, Ok<EmployeeAccount>, NotFound, ProblemHttpResult>> (
                Guid id, CreateAccountRequest request, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(
                    new CreateEmployeeAccountCommand(id, request.Password, request.RoleId!.Value), ct);

                if (result.Status == StatusCodes.Status404NotFound)
                    return TypedResults.NotFound();
                if (result.Account is not { } account)
                    return TypedResults.Problem(result.Error, statusCode: result.Status);

                return account.LinkedExisting
                    ? TypedResults.Ok(account)
                    : TypedResults.Created((string?)null, account);
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
