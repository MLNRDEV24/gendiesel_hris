using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Pages;

/// <summary>Returns false when the path does not look like one of the app's screens.</summary>
public record RecordPageViewCommand([Required, MaxLength(200)] string Path) : IRequest<bool>;

public partial class RecordPageViewHandler(AppDbContext db) : IRequestHandler<RecordPageViewCommand, bool>
{
    /// <summary>"/", or lower-case words and ids separated by slashes.</summary>
    [GeneratedRegex("^/$|^(/([a-z-]+|:id))+$")]
    private static partial Regex ScreenPath();

    public async Task<bool> Handle(RecordPageViewCommand request, CancellationToken cancellationToken)
    {
        // Every record's edit screen counts as one screen, so ids are left out of the path.
        var path = string.Join('/', request.Path.Trim().ToLowerInvariant().Split('/')
            .Select(part => Guid.TryParse(part, out _) ? ":id" : part));
        if (path.Length > 100 || !ScreenPath().IsMatch(path))
            return false;

        if (await CountAsync(path, cancellationToken) > 0)
            return true;

        db.Pages.Add(new Page { Path = path, Views = 1 });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Someone else opened this screen for the first time at the same moment.
            db.ChangeTracker.Clear();
            if (await CountAsync(path, cancellationToken) == 0)
                throw;
        }

        return true;
    }

    /// <summary>Adds one view in the database itself, so that views at the same moment are all counted.</summary>
    private Task<int> CountAsync(string path, CancellationToken cancellationToken) =>
        db.Pages.Where(p => p.Path == path).ExecuteUpdateAsync(
            set => set
                .SetProperty(p => p.Views, p => p.Views + 1)
                // This goes around SaveChanges, which would otherwise set the date.
                .SetProperty(p => p.DateUpdated, DateTime.UtcNow),
            cancellationToken);
}

public class RecordPageViewEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/pages/views",
            async Task<Results<NoContent, ProblemHttpResult>> (
                RecordPageViewCommand command, ISender sender, CancellationToken ct) =>
                await sender.Send(command, ct)
                    ? TypedResults.NoContent()
                    : TypedResults.Problem("That is not a screen of this app.",
                        statusCode: StatusCodes.Status400BadRequest))
            .RequireAuthorization();
}
