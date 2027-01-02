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
    /// <summary>In pesos, for a year. Only HR may see or set it.</summary>
    public decimal? AnnualSalaryBudget { get; set; }
    public ManpowerFormStatus Status { get; set; } = ManpowerFormStatus.Pending;
}
