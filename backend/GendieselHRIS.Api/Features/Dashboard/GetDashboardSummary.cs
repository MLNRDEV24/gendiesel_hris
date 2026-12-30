using System.Globalization;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Features.Dashboard;

public record CountByLabel(string Label, int Count);

/// <summary>Counts of active records only.</summary>
public record DashboardSummary(
    int ActiveEmployees,
    int ActiveDepartments,
    int PendingManpowerForms,
    List<CountByLabel> EmployeesByDepartment,
    List<CountByLabel> ManpowerFormsByStatus,
    List<CountByLabel> HiresByMonth);

public record GetDashboardSummaryQuery : IRequest<DashboardSummary>;

public class GetDashboardSummaryHandler(AppDbContext db)
    : IRequestHandler<GetDashboardSummaryQuery, DashboardSummary>
{
    public async Task<DashboardSummary> Handle(GetDashboardSummaryQuery request, CancellationToken cancellationToken)
    {
        var employees = db.Employees.AsNoTracking().Where(e => e.IsActive);

        var byDepartment = await employees
            .GroupBy(e => e.Department.Name)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var byStatus = await db.ManpowerForms.AsNoTracking()
            .Where(f => f.IsActive)
            .GroupBy(f => f.Status)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.Key, g => g.Count, cancellationToken);

        // The current month and the eleven before it.
        var today = DateOnly.FromDateTime(DateTime.Today);
        var firstMonth = new DateOnly(today.Year, today.Month, 1).AddMonths(-11);
        var hires = await employees
            .Where(e => e.HireDate >= firstMonth && e.HireDate <= today)
            .GroupBy(e => new { e.HireDate.Year, e.HireDate.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
            .ToListAsync(cancellationToken);

        return new(
            byDepartment.Sum(d => d.Count),
            await db.Departments.CountAsync(d => d.IsActive, cancellationToken),
            byStatus.GetValueOrDefault(ManpowerFormStatus.Pending),
            [.. byDepartment.OrderByDescending(d => d.Count).ThenBy(d => d.Key)
                .Select(d => new CountByLabel(d.Key, d.Count))],
            // Every status is listed, including those with no forms.
            [.. Enum.GetValues<ManpowerFormStatus>()
                .Select(s => new CountByLabel(s.ToString(), byStatus.GetValueOrDefault(s)))],
            [.. Enumerable.Range(0, 12).Select(firstMonth.AddMonths)
                .Select(month => new CountByLabel(
                    month.ToString("MMM yyyy", CultureInfo.InvariantCulture),
                    hires.FirstOrDefault(h => h.Year == month.Year && h.Month == month.Month)?.Count ?? 0))]);
    }
}

public class GetDashboardSummaryEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapGet("/api/dashboard",
            async Task<Ok<DashboardSummary>> (ISender sender, CancellationToken ct) =>
                TypedResults.Ok(await sender.Send(new GetDashboardSummaryQuery(), ct)))
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin, Roles.HR));
}
