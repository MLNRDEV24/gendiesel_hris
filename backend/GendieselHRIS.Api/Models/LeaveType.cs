namespace GendieselHRIS.Api.Models;

public class LeaveType : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public bool IsPaid { get; set; }
}
