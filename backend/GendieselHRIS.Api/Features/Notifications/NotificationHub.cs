using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace GendieselHRIS.Api.Features.Notifications;

public interface INotificationClient
{
    Task ReceiveNotification(string message);
    /// <summary>A notification was saved for this account, to be read from the API.</summary>
    Task NotificationSaved();
}

[Authorize]
public class NotificationHub : Hub<INotificationClient>
{
    public const string HrGroup = "hr";

    public override async Task OnConnectedAsync()
    {
        if (Context.User!.IsInRole(Roles.Admin) || Context.User.IsInRole(Roles.HR))
            await Groups.AddToGroupAsync(Context.ConnectionId, HrGroup);

        await base.OnConnectedAsync();
    }
}

public class NotificationHubEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) => app.MapHub<NotificationHub>("/hubs/notifications");
}
