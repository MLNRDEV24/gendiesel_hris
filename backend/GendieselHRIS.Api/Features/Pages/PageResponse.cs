using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.Pages;

/// <summary>DateCreated is the first view. DateUpdated is the latest one, and null after only one.</summary>
public record PageResponse(Guid Id, string Path, int Views, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<Page, PageResponse>> Projection =
        p => new(p.Id, p.Path, p.Views, p.DateCreated, p.DateUpdated);
}
