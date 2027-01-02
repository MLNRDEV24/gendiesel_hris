using System.Linq.Expressions;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Positions;

public record PositionResponse(
    Guid Id, string Name, string? Description, Guid? DepartmentId, string? DepartmentName,
    bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<Position, PositionResponse>> Projection =
        p => new(p.Id, p.Name, p.Description, p.DepartmentId,
            p.Department == null ? null : p.Department.Name, p.IsActive, p.DateCreated, p.DateUpdated);
}

public enum PositionError { None, NameTaken, InvalidDepartment }

/// <summary>The saved position, or why it was not saved. Both empty means there is no such position.</summary>
public record PositionResult(PositionResponse? Position, PositionError Error = PositionError.None);

internal static class PositionQueries
{
    public static Task<PositionResponse> GetSavedPositionAsync(
        this AppDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.Positions.AsNoTracking()
            .Where(p => p.Id == id)
            .Select(PositionResponse.Projection)
            .SingleAsync(cancellationToken);

    public static ProblemHttpResult ToProblem(this PositionError error) =>
        error == PositionError.NameTaken
            ? TypedResults.Problem("A position with that name already exists.",
                statusCode: StatusCodes.Status409Conflict)
            : TypedResults.Problem("Choose an existing, active department.",
                statusCode: StatusCodes.Status400BadRequest);
}
