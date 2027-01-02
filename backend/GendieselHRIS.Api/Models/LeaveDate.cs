namespace GendieselHRIS.Api.Models;

/// <summary>One day of a leave request, which can be approved or rejected on its own.</summary>
public class LeaveDate : BaseEntity
{
    public Guid LeaveRequestFormId { get; set; }
    public LeaveRequestForm LeaveRequestForm { get; set; } = null!;
    public DateOnly Date { get; set; }
    /// <summary>One of the <see cref="LeaveStatus"/> values.</summary>
    public string Status { get; set; } = LeaveStatus.Pending;
    public string? Notes { get; set; }
}
