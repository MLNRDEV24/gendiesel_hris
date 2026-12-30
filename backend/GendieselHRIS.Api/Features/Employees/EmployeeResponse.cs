using System.Linq.Expressions;
using GendieselHRIS.Api.Domain;

namespace GendieselHRIS.Api.Features.Employees;

public record EmployeeResponse(
    Guid Id,
    string EmployeeNumber,
    string FirstName,
    string LastName,
    string Email,
    string Position,
    DateOnly HireDate,
    Guid DepartmentId,
    string DepartmentName,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated)
{
    public static readonly Expression<Func<Employee, EmployeeResponse>> Projection =
        e => new(e.Id, e.EmployeeNumber, e.FirstName, e.LastName, e.Email, e.Position, e.HireDate,
            e.DepartmentId, e.Department.Name, e.IsActive, e.DateCreated, e.DateUpdated);
}
