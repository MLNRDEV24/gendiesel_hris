using System.Linq.Expressions;
using GendieselHRIS.Api.Models;

namespace GendieselHRIS.Api.Features.Positions;

public record PositionResponse(
    Guid Id, string Name, string? Description, bool IsActive, DateTime DateCreated, DateTime? DateUpdated)
{
    public static readonly Expression<Func<Position, PositionResponse>> Projection =
        d => new(d.Id, d.Name, d.Description, d.IsActive, d.DateCreated, d.DateUpdated);

    public static readonly Func<Position, PositionResponse> From = Projection.Compile();
}
