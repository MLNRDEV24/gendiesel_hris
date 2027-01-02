using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.LeaveRequestForms;

/// <summary>One date of a request as sent in. The status is only taken from admins and HR.</summary>
public record LeaveDateInput(
    [Required] DateOnly? Date,
    [AllowedValues(LeaveStatus.Pending, LeaveStatus.Approved, LeaveStatus.Rejected, null)] string? Status,
    [MaxLength(500)] string? Notes);

public static class LeaveDateRules
{
    /// <summary>Why the dates cannot be accepted, or null when they can.</summary>
    public static string? Problem(List<LeaveDateInput> dates) =>
        dates.Count == 0 ? "Add at least one leave date."
        : dates.Select(d => d.Date).Distinct().Count() != dates.Count ? "Each date can be listed only once."
        : null;
}
