using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Departments;

public record GetDepartmentByIdQuery(Guid Id) : IRequest<DepartmentResponse?>;

public class GetDepartmentByIdHandler(AppDbContext db)
    : IRequestHandler<GetDepartmentByIdQuery, DepartmentResponse?>
{
    public Task<DepartmentResponse?> Handle(GetDepartmentByIdQuery request, CancellationToken cancellationToken) =>
        db.Departments.AsNoTracking()
            .Where(d => d.Id == request.Id)
            .Select(DepartmentResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetDepartmentByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/departments/{id:guid}",
            async Task<Results<Ok<DepartmentResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetDepartmentByIdQuery(id), ct) is { } department
                    ? TypedResults.Ok(department)
                    : TypedResults.NotFound())
            .RequireAuthorization();
}
