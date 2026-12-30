using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Models;

/// <summary>Has to derive from IdentityUser, so it takes the audit fields from IAuditable.</summary>
public class ApplicationUser : IdentityUser<Guid>, IAuditable
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public DateTime DateCreated { get; set; }
    public DateTime? DateUpdated { get; set; }
    public bool IsActive { get; set; } = true;
}
