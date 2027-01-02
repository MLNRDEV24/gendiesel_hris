using Microsoft.AspNetCore.Http.HttpResults;

namespace GendieselHRIS.Api.Common;

/// <summary>What a command made, or why it was refused.</summary>
public record Outcome<T>(T? Value, int Status = StatusCodes.Status200OK, string? Problem = null) where T : class
{
    public static Outcome<T> Invalid(string problem) => new(null, StatusCodes.Status400BadRequest, problem);
    public static Outcome<T> Conflict(string problem) => new(null, StatusCodes.Status409Conflict, problem);
    public static Outcome<T> Forbidden(string problem) => new(null, StatusCodes.Status403Forbidden, problem);
    public static Outcome<T> Missing() => new(null, StatusCodes.Status404NotFound, "Not found.");

    public ProblemHttpResult ToProblem() => TypedResults.Problem(Problem, statusCode: Status);
}
