using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.LeaveTypes;

public record LeaveTypeResponse(
    Guid Id, string Title, bool IsPaid, bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<LeaveType, LeaveTypeResponse>> Projection =
        l => new(l.Id, l.Title, l.IsPaid, l.IsActive, l.DateCreated, l.DateUpdated);

    public static readonly Func<LeaveType, LeaveTypeResponse> From = Projection.Compile();
}
