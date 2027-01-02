using System.Security.Claims;
using System.Text.Json;
using GendieselHRIS.Api.Common.Persistence;
using GendieselHRIS.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GendieselHRIS.Api.Common.Auditing;

/// <summary>
/// Records every create, read, update and delete call to the API. Goes after authentication, to know
/// who is calling, and before authorization, so that refused calls are recorded too.
/// </summary>
public class AuditLogMiddleware(RequestDelegate next, IServiceScopeFactory scopes, ILogger<AuditLogMiddleware> logger)
{
    private const string LoginPath = "/api/auth/login";
    private const string LogoutPath = "/api/auth/logout";

    public async Task InvokeAsync(HttpContext context)
    {
        if (!ShouldRecord(context))
        {
            await next(context);
            return;
        }

        var body = await AuditBody.ReadAsync(context.Request);
        // Stays 500 when the request throws before a response code is set.
        var status = StatusCodes.Status500InternalServerError;
        try
        {
            await next(context);
            status = context.Response.StatusCode;
        }
        catch (BadHttpRequestException exception)
        {
            status = exception.StatusCode;
            throw;
        }
        finally
        {
            await SaveAsync(context, body, status);
        }
    }

    private static bool ShouldRecord(HttpContext context)
    {
        var path = context.Request.Path;
        return path.StartsWithSegments("/api")
            && ActionFor(context.Request.Method) is not null
            // Every page load asks who is signed in, and reading the log would only add to the log.
            && !path.StartsWithSegments("/api/auth/me")
            && !path.StartsWithSegments("/api/audit-logs")
            // Sent on every change of screen, and counted on the Page views page instead.
            && !path.StartsWithSegments("/api/pages/views")
            // Read on every page load, like the signed-in user.
            && !(HttpMethods.IsGet(context.Request.Method) && path.StartsWithSegments("/api/notifications"))
            // Addresses that are not part of the API are left out.
            && context.GetEndpoint() is RouteEndpoint { RoutePattern.RawText: { } route }
            && !route.Contains("{**");
    }

    private static string? ActionFor(string method) => method switch
    {
        "POST" => "Create",
        "GET" => "Read",
        "PUT" or "PATCH" => "Update",
        "DELETE" => "Delete",
        _ => null
    };

    private async Task SaveAsync(HttpContext context, string? body, int status)
    {
        try
        {
            // A context of its own: the request's may hold changes that failed to save.
            await using var scope = scopes.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var request = context.Request;
            var isLogin = request.Path.Equals(LoginPath, StringComparison.OrdinalIgnoreCase);
            Guid? userId = Guid.TryParse(context.User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id)
                ? id
                : null;
            var email = context.User.FindFirstValue(JwtRegisteredClaimNames.Email);

            // Signing in has no token yet. A failed attempt keeps the email but is not pinned on the account.
            if (isLogin && (email = EmailFrom(body)) is not null && status == StatusCodes.Status200OK)
            {
                var normalized = email.ToUpperInvariant();
                userId = await db.Users.Where(u => u.NormalizedEmail == normalized)
                    .Select(u => (Guid?)u.Id)
                    .FirstOrDefaultAsync();
            }

            db.AuditLogs.Add(new AuditLog
            {
                Action = isLogin ? "Login"
                    : request.Path.Equals(LogoutPath, StringComparison.OrdinalIgnoreCase) ? "Logout"
                    : ActionFor(request.Method)!,
                Method = request.Method,
                Path = Limit(request.Path.Value!, 500),
                StatusCode = status,
                UserId = userId,
                EmployeeId = userId is null
                    ? null
                    : await db.Employees.Where(e => e.UserId == userId).Select(e => (Guid?)e.Id).FirstOrDefaultAsync(),
                UserEmail = email is null ? null : Limit(email, 256),
                RequestBody = body
            });
            await db.SaveChangesAsync();
        }
        catch (Exception exception)
        {
            // The request has already been handled; a logging failure must not turn it into an error.
            logger.LogError(exception, "The audit log entry for {Method} {Path} was not saved.",
                context.Request.Method, context.Request.Path);
        }
    }

    private static string? EmailFrom(string? body)
    {
        if (body is null)
            return null;

        using var document = JsonDocument.Parse(body);
        if (document.RootElement.ValueKind != JsonValueKind.Object)
            return null;

        foreach (var property in document.RootElement.EnumerateObject())
        {
            if (property.Name.Equals("email", StringComparison.OrdinalIgnoreCase)
                && property.Value.ValueKind == JsonValueKind.String)
                return property.Value.GetString();
        }

        return null;
    }

    private static string Limit(string value, int length) => value.Length <= length ? value : value[..length];
}
