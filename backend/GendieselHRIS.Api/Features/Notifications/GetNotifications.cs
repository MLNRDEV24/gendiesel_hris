using System.Security.Claims;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Notifications;

public record NotificationResponse(
    Guid Id, string Message, Guid? LeaveRequestFormId, bool IsRead, DateTime DateCreated);

/// <summary>The caller's own notifications, newest first.</summary>
public record GetNotificationsQuery(Guid UserId) : IRequest<List<NotificationResponse>>;

public class GetNotificationsHandler(AppDbContext db)
    : IRequestHandler<GetNotificationsQuery, List<NotificationResponse>>
{
    private const int Latest = 50;

    public Task<List<NotificationResponse>> Handle(
        GetNotificationsQuery request, CancellationToken cancellationToken) =>
        db.Notifications.AsNoTracking()
            .Where(n => n.Employee.UserId == request.UserId && n.IsActive)
            .OrderByDescending(n => n.DateCreated)
            .Take(Latest)
            .Select(n => new NotificationResponse(n.Id, n.Message, n.LeaveRequestFormId, n.IsRead, n.DateCreated))
            .ToListAsync(cancellationToken);
}

public class GetNotificationsEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/notifications",
            async Task<Ok<List<NotificationResponse>>> (ClaimsPrincipal user, ISender sender, CancellationToken ct) =>
                TypedResults.Ok(await sender.Send(new GetNotificationsQuery(Caller.From(user).UserId), ct)))
            .RequireAuthorization();
}
