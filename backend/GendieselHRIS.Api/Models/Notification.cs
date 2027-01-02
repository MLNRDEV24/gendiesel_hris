namespace GendieselHRIS.Api.Models;

/// <summary>A message kept for one employee until they read it.</summary>
public class Notification : BaseEntity
{
    /// <summary>Who it is for.</summary>
    public Guid EmployeeId { get; set; }
    public Employee Employee { get; set; } = null!;
    public string Message { get; set; } = string.Empty;
    /// <summary>The leave request it is about, if any.</summary>
    public Guid? LeaveRequestFormId { get; set; }
    public LeaveRequestForm? LeaveRequestForm { get; set; }
    public bool IsRead { get; set; }
}
