using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Employees;

public record GetEmployeeByIdQuery(Guid Id) : IRequest<EmployeeResponse?>;

public class GetEmployeeByIdHandler(AppDbContext db) : IRequestHandler<GetEmployeeByIdQuery, EmployeeResponse?>
{
    public Task<EmployeeResponse?> Handle(GetEmployeeByIdQuery request, CancellationToken cancellationToken) =>
        db.Employees.AsNoTracking()
            .Where(e => e.Id == request.Id)
            .Select(EmployeeResponse.Projection)
            .FirstOrDefaultAsync(cancellationToken);
}

public class GetEmployeeByIdEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/employees/{id:guid}",
            async Task<Results<Ok<EmployeeResponse>, NotFound>> (Guid id, ISender sender, CancellationToken ct) =>
                await sender.Send(new GetEmployeeByIdQuery(id), ct) is { } employee
                    ? TypedResults.Ok(employee)
                    : TypedResults.NotFound())
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
