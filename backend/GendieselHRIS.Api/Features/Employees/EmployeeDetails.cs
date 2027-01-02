using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Common.Validation;
using GendieselHRIS.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

/// <summary>The fields a caller can set, shared by create and update.</summary>
public record EmployeeDetails(
    [Required, MaxLength(20)] string EmployeeNumber,
    [Required, TrimmedMinLength(2), MaxLength(100)] string FirstName,
    [Required, TrimmedMinLength(2), MaxLength(100)] string LastName,
    [Required, EmailAddress, TrimmedMinLength(6), MaxLength(256)] string Email,
    [Required, PhoneNumberDigits(7), MaxLength(30)] string PhoneNumber,
    [Required] DateOnly? HireDate,
    [Required] Guid? DepartmentId,
    [Required] Guid? PositionId,
    Guid? ManagerId)
{
    public void ApplyTo(Employee employee)
    {
        employee.EmployeeNumber = EmployeeNumber.Trim();
        employee.FirstName = FirstName.Trim();
        employee.LastName = LastName.Trim();
        employee.Email = Email.Trim();
        employee.PhoneNumber = PhoneNumber.Trim();
        employee.HireDate = HireDate!.Value;
        employee.DepartmentId = DepartmentId!.Value;
        employee.PositionId = PositionId!.Value;
        employee.ManagerId = ManagerId;
    }
}

public enum SaveError { None, NotFound, DuplicateNumber, DuplicateEmail, InvalidDepartment, InvalidPosition, InvalidManager }

public record SaveEmployeeResult(EmployeeResponse? Employee, SaveError Error = SaveError.None);

public static class EmployeeRules
{
    /// <param name="existing">The employee being updated, or null when creating.</param>
    public static async Task<SaveError> CheckAsync(
        this AppDbContext db, EmployeeDetails details, Employee? existing, CancellationToken cancellationToken)
    {
        var number = details.EmployeeNumber.Trim();
        var id = existing?.Id ?? Guid.Empty;

        if (await db.IsEmployeeEmailTakenAsync(details.Email, existing?.Id, cancellationToken))
            return SaveError.DuplicateEmail;

        if (await db.Employees.AnyAsync(e => e.Id != id && e.EmployeeNumber == number, cancellationToken))
            return SaveError.DuplicateNumber;

        // Someone already in a department or position that was later deactivated can still be edited.
        if (existing?.DepartmentId != details.DepartmentId
            && !await db.Departments.AnyAsync(d => d.Id == details.DepartmentId && d.IsActive, cancellationToken))
            return SaveError.InvalidDepartment;

        if (existing?.PositionId != details.PositionId
            && !await db.Positions.AnyAsync(p => p.Id == details.PositionId && p.IsActive, cancellationToken))
            return SaveError.InvalidPosition;

        if (details.ManagerId is { } managerId && managerId != existing?.ManagerId
            && !await db.CanReportToAsync(existing?.Id, managerId, cancellationToken))
            return SaveError.InvalidManager;

        return SaveError.None;
    }

    /// <summary>
    /// The manager must be an active employee, and neither the person nor anyone who already reports
    /// to them, which would make the chain of managers a circle.
    /// </summary>
    private static async Task<bool> CanReportToAsync(
        this AppDbContext db, Guid? employeeId, Guid managerId, CancellationToken cancellationToken)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == managerId && e.IsActive, cancellationToken))
            return false;

        var seen = new HashSet<Guid>();
        for (Guid? above = managerId; above is { } id && seen.Add(id);)
        {
            if (id == employeeId)
                return false;

            above = await db.Employees.Where(e => e.Id == id)
                .Select(e => e.ManagerId)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return true;
    }

    public static Task<EmployeeResponse> GetResponseAsync(
        this AppDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.Employees.AsNoTracking()
            .Where(e => e.Id == id)
            .Select(EmployeeResponse.Projection)
            .SingleAsync(cancellationToken);
}

public static class EmployeeProblems
{
    public static Microsoft.AspNetCore.Http.HttpResults.ProblemHttpResult From(SaveError error) => error switch
    {
        SaveError.DuplicateEmail => TypedResults.Problem(
            "Another employee already uses that email.",
            statusCode: StatusCodes.Status409Conflict),
        SaveError.DuplicateNumber => TypedResults.Problem(
            "Another employee already has that employee number.",
            statusCode: StatusCodes.Status409Conflict),
        SaveError.InvalidDepartment => TypedResults.Problem(
            "Choose an existing, active department.",
            statusCode: StatusCodes.Status400BadRequest),
        SaveError.InvalidPosition => TypedResults.Problem(
            "Choose an existing, active position.",
            statusCode: StatusCodes.Status400BadRequest),
        SaveError.InvalidManager => TypedResults.Problem(
            "Choose an active employee as manager, not this person or anyone who reports to them.",
            statusCode: StatusCodes.Status400BadRequest),
        _ => throw new InvalidOperationException($"No problem response for {error}.")
    };
}
