namespace GendieselHRIS.Api.Models;

/// <summary>A screen of the web app, and how often people have opened it.</summary>
public class Page : BaseEntity
{
    /// <summary>The screen's address, with record ids written as ":id".</summary>
    public string Path { get; set; } = string.Empty;
    public int Views { get; set; }
}
