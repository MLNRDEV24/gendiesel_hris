using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.Employees;

public record EmployeeResponse(
    Guid Id,
    string EmployeeNumber,
    string FirstName,
    string LastName,
    string Email,
    string PhoneNumber,
    DateOnly HireDate,
    Guid DepartmentId,
    string DepartmentName,
    Guid PositionId,
    string PositionName,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated,
    Guid? UserId,
    bool WithAccount,
    Guid? ManagerId,
    string? ManagerName)
{
    public static readonly Expression<Func<Employee, EmployeeResponse>> Projection =
        e => new(e.Id, e.EmployeeNumber, e.FirstName, e.LastName, e.Email, e.PhoneNumber,
            e.HireDate,
            e.DepartmentId, e.Department.Name, e.PositionId, e.Position.Name, e.IsActive, e.DateCreated, e.DateUpdated,
            e.UserId, e.WithAccount, e.ManagerId,
            e.Manager == null ? null : e.Manager.FirstName + " " + e.Manager.LastName);
}
