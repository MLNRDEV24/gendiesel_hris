using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Notifications;

public record MarkNotificationsReadCommand(Guid UserId) : IRequest;

public class MarkNotificationsReadHandler(AppDbContext db) : IRequestHandler<MarkNotificationsReadCommand>
{
    public Task Handle(MarkNotificationsReadCommand request, CancellationToken cancellationToken) =>
        db.Notifications
            .Where(n => n.Employee.UserId == request.UserId && !n.IsRead)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(n => n.IsRead, true)
                    // This goes around SaveChanges, which would otherwise set the date.
                    .SetProperty(n => n.DateUpdated, DateTime.UtcNow),
                cancellationToken);
}

public class MarkNotificationsReadEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/notifications/read",
            async Task<NoContent> (ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
            {
                await sender.Send(new MarkNotificationsReadCommand(Caller.From(user).UserId), ct);
                return TypedResults.NoContent();
            })
            .RequireAuthorization();
}
