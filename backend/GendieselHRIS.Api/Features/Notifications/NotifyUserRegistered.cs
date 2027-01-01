using GendieselHRIS.Api.Features.Employees;
using MediatR;
using Microsoft.AspNetCore.SignalR;

namespace GendieselHRIS.Api.Features.Notifications;

public class NotifyUserRegisteredHandler(IHubContext<NotificationHub, INotificationClient> hub)
    : INotificationHandler<UserRegistered>
{
    public Task Handle(UserRegistered notification, CancellationToken cancellationToken) =>
        hub.Clients.Group(NotificationHub.HrGroup)
            .ReceiveNotification($"{notification.FullName} was added as {notification.Role}.");
}
