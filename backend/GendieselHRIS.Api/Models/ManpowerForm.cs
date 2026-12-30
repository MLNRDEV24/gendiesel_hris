using System.Text.Json.Serialization;

namespace GendieselHRIS.Api.Models;

[JsonConverter(typeof(JsonStringEnumConverter<ManpowerFormStatus>))]
public enum ManpowerFormStatus
{
    Pending,
    Approved,
    Rejected
}

/// <summary>A request to fill a position. DateCreated, DateUpdated and IsActive come from BaseEntity.</summary>
public class ManpowerForm : BaseEntity
{
    public string JobTitle { get; set; } = string.Empty;
    public string? Description { get; set; }
    public ManpowerFormStatus Status { get; set; } = ManpowerFormStatus.Pending;
}
