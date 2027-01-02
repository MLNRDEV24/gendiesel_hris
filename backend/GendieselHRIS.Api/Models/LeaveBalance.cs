namespace GendieselHRIS.Api.Models;

/// <summary>How many days of one leave type an employee has left.</summary>
public class LeaveBalance : BaseEntity
{
    public Guid EmployeeId { get; set; }
    public Employee Employee { get; set; } = null!;
    public Guid LeaveTypeId { get; set; }
    public LeaveType LeaveType { get; set; } = null!;
    /// <summary>In days; may be a fraction, such as a half day.</summary>
    public decimal AvailableBalance { get; set; }
}
