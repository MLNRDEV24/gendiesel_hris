using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auditing;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Common.Pagination;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Features.LeaveRequestForms;
using GendieselHRIS.Api.Features.Notifications;
using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// On a developer's PC, the .env file in the repository root (ignored by git) wins over other settings.
if (builder.Environment.IsDevelopment())
    builder.Configuration.AddDotEnv(Path.Combine(builder.Environment.ContentRootPath, "..", "..", ".env"));

builder.Services.AddOpenApi();
builder.Services.AddValidation();
builder.Services.AddProblemDetails();
builder.Services.AddSignalR();
builder.Services.AddSingleton<IUserIdProvider, UserIdProvider>();
builder.Services.AddScoped<ILeaveRequestService, LeaveRequestService>();
builder.Services.AddSingleton<IPaginationService, PaginationService>();
builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssemblyContaining<Program>());

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(PostgresConnection.Normalize(builder.Configuration.GetConnectionString("DefaultConnection"))));

builder.Services
    .AddIdentityCore<ApplicationUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Lockout.MaxFailedAccessAttempts = 5;
    })
    .AddRoles<ApplicationRole>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddJwtAuth();

var app = builder.Build();

// Hosted deployments opt in, so a new database gets its tables, roles and first admin.
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
    await DbSeeder.SeedAsync(app.Services);

if (app.Environment.IsDevelopment())
    app.MapOpenApi();
else
    app.UseHttpsRedirection();

// The published container serves the built React app from wwwroot.
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseMiddleware<AuditLogMiddleware>();
app.UseAuthorization();

app.MapSliceEndpoints();
app.MapGet("/health", () => Results.Ok());

// An unknown API route stays a 404; any other path is a page in the React app.
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();
