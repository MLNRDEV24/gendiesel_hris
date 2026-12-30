using GendieselHRIS.Api.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace GendieselHRIS.Api.Hubs;

public interface INotificationClient
{
    Task ReceiveNotification(string message);
}

[Authorize]
public class NotificationHub : Hub<INotificationClient>
{
    public const string Path = "/hubs/notifications";
    public const string HrGroup = "hr";

    public override async Task OnConnectedAsync()
    {
        if (Context.User!.IsInRole(Roles.Admin) || Context.User.IsInRole(Roles.HR))
            await Groups.AddToGroupAsync(Context.ConnectionId, HrGroup);

        await base.OnConnectedAsync();
    }
}
