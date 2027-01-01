using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Models;

/// <summary>Has to derive from IdentityRole, so it takes the audit fields from IAuditable.</summary>
public class ApplicationRole : IdentityRole<Guid>, IAuditable
{
    public string? Description { get; set; }
    public DateTime DateCreated { get; set; }
    public DateTime? DateUpdated { get; set; }
    public bool IsActive { get; set; } = true;
}
