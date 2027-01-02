namespace GendieselHRIS.Api.Models;

/// <summary>One create, read, update or delete call to the API. Written once and never changed.</summary>
public class AuditLog : BaseEntity
{
    /// <summary>Create, Read, Update, Delete or Login.</summary>
    public string Action { get; set; } = string.Empty;
    public string Method { get; set; } = string.Empty;
    public string Path { get; set; } = string.Empty;
    /// <summary>The HTTP response code.</summary>
    public int StatusCode { get; set; }
    // No foreign keys: the history must outlive whatever it points at.
    public Guid? UserId { get; set; }
    public Guid? EmployeeId { get; set; }
    public string? UserEmail { get; set; }
    /// <summary>The JSON that was sent, with passwords and tokens masked.</summary>
    public string? RequestBody { get; set; }
}
