namespace GendieselHRIS.Api.Models;

public class Position : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    /// <summary>Null only for positions made before they belonged to a department.</summary>
    public Guid? DepartmentId { get; set; }
    public Department? Department { get; set; }
}
