using GendieselHRIS.Api.Features.ManpowerForms;
using MediatR;
using Microsoft.AspNetCore.SignalR;

namespace GendieselHRIS.Api.Features.Notifications;

/// <summary>Tells every signed-in admin and HR user about a new manpower request.</summary>
public class NotifyManpowerFormSubmittedHandler(IHubContext<NotificationHub, INotificationClient> hub)
    : INotificationHandler<ManpowerFormSubmitted>
{
    public Task Handle(ManpowerFormSubmitted notification, CancellationToken cancellationToken) =>
        hub.Clients.Group(NotificationHub.HrGroup)
            .ReceiveNotification($"New manpower request: {notification.JobTitle}.");
}
