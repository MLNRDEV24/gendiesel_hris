namespace GendieselHRIS.Api.Models;

/// <summary>Audit fields. The dates are filled in by AppDbContext on save.</summary>
public interface IAuditable
{
    DateTime DateCreated { get; set; }
    DateTime? DateUpdated { get; set; }
    bool IsActive { get; set; }
}

public abstract class BaseEntity : IAuditable
{
    /// <summary>Left empty on new entities; EF Core generates a sequential GUID.</summary>
    public Guid Id { get; set; }
    public DateTime DateCreated { get; set; }
    public DateTime? DateUpdated { get; set; }
    public bool IsActive { get; set; } = true;
}
