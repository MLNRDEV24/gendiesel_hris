namespace GendieselHRIS.Api.Models;

/// <summary>An HR record. Separate from ApplicationUser: not every employee needs a login, and one who does has exactly one.</summary>
public class Employee : BaseEntity
{
    public string EmployeeNumber { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public DateOnly HireDate { get; set; }
    public Guid DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public Guid PositionId { get; set; }
    public Position Position { get; set; } = null!;
    /// <summary>Another employee, or null for someone who reports to nobody.</summary>
    public Guid? ManagerId { get; set; }
    public Employee? Manager { get; set; }
    /// <summary>The employee's sign-in account, if any.</summary>
    public Guid? UserId { get; set; }
    public ApplicationUser? User { get; set; }
    /// <summary>True when the employee has an account. The database works it out from UserId.</summary>
    public bool WithAccount { get; private set; }
}
