namespace GendieselHRIS.Api.Models;

public class Position : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}
