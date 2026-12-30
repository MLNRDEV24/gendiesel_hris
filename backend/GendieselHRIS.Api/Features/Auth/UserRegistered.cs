using GendieselHRIS.Api.Hubs;
using MediatR;
using Microsoft.AspNetCore.SignalR;

namespace GendieselHRIS.Api.Features.Auth;

public record UserRegistered(string UserId, string FullName, string Role) : INotification;

public class UserRegisteredHandler(IHubContext<NotificationHub, INotificationClient> hub)
    : INotificationHandler<UserRegistered>
{
    public Task Handle(UserRegistered notification, CancellationToken cancellationToken) =>
        hub.Clients.Group(NotificationHub.HrGroup)
            .ReceiveNotification($"{notification.FullName} was added as {notification.Role}.");
}
