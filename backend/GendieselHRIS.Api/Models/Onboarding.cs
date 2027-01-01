namespace GendieselHRIS.Api.Models;

/// <summary>A document a new hire is asked for.</summary>
public class Onboarding : BaseEntity
{
    public string DocumentTitle { get; set; } = string.Empty;
    public bool IsRequired { get; set; }
}
