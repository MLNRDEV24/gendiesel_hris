namespace GendieselHRIS.Api.Models;

/// <summary>An employee's request for leave on one or more dates.</summary>
public class LeaveRequestForm : BaseEntity
{
    public Guid EmployeeId { get; set; }
    public Employee Employee { get; set; } = null!;
    public Guid LeaveTypeId { get; set; }
    public LeaveType LeaveType { get; set; } = null!;
    /// <summary>One of the <see cref="LeaveStatus"/> values.</summary>
    public string Status { get; set; } = LeaveStatus.Pending;
    public string? Notes { get; set; }
    /// <summary>The day the request was made, in Philippine time.</summary>
    public DateOnly DateFiled { get; set; }
    public List<LeaveDate> Dates { get; set; } = [];
}
