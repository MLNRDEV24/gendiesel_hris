using System.Linq.Expressions;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

public record LeaveDateResponse(Guid Id, DateOnly Date, string Status, string? Notes, bool IsUnpaid);

public record LeaveRequestFormResponse(
    Guid Id,
    Guid EmployeeId,
    string EmployeeName,
    Guid? ManagerId,
    Guid LeaveTypeId,
    string LeaveTypeTitle,
    string Status,
    string? Notes,
    DateOnly DateFiled,
    bool IsActive,
    DateTime DateCreated,
    DateTime? DateUpdated,
    List<LeaveDateResponse> Dates)
{
    public static readonly Expression<Func<LeaveRequestForm, LeaveRequestFormResponse>> Projection =
        f => new(f.Id, f.EmployeeId, f.Employee.FirstName + " " + f.Employee.LastName, f.Employee.ManagerId,
            f.LeaveTypeId, f.LeaveType.Title, f.Status, f.Notes, f.DateFiled, f.IsActive, f.DateCreated, f.DateUpdated,
            f.Dates.Where(d => d.IsActive)
                .OrderBy(d => d.Date)
                .Select(d => new LeaveDateResponse(d.Id, d.Date, d.Status, d.Notes, d.IsUnpaid))
                .ToList());
}

public static class LeaveRequestFormQueries
{
    public static Task<LeaveRequestFormResponse> GetSavedRequestAsync(
        this AppDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.LeaveRequestForms.AsNoTracking()
            .Where(f => f.Id == id)
            .Select(LeaveRequestFormResponse.Projection)
            .SingleAsync(cancellationToken);
}
