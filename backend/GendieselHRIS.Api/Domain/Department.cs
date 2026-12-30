namespace GendieselHRIS.Api.Domain;

public class Department : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}
