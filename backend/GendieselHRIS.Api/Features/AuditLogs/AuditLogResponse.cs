using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.AuditLogs;

public record AuditLogResponse(
    Guid Id,
    string Action,
    string Method,
    string Path,
    int StatusCode,
    Guid? UserId,
    Guid? EmployeeId,
    string? UserEmail,
    string? RequestBody,
    DateTime DateCreated)
{
    public static readonly Expression<Func<AuditLog, AuditLogResponse>> Projection =
        a => new(a.Id, a.Action, a.Method, a.Path, a.StatusCode, a.UserId, a.EmployeeId, a.UserEmail,
            a.RequestBody, a.DateCreated);
}
