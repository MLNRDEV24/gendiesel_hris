using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Common.Persistence;

/// <summary>Applies migrations and creates the roles and the accounts named in the settings.</summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var provider = scope.ServiceProvider;

        await provider.GetRequiredService<AppDbContext>().Database.MigrateAsync();

        var roles = provider.GetRequiredService<RoleManager<ApplicationRole>>();
        foreach (var role in Roles.All)
        {
            if (!await roles.RoleExistsAsync(role))
                Ensure(await roles.CreateAsync(new ApplicationRole { Name = role }));
        }

        var config = provider.GetRequiredService<IConfiguration>();
        var users = provider.GetRequiredService<UserManager<ApplicationUser>>();

        await SeedAccountAsync(users, config["Seed:AdminEmail"], config["Seed:AdminPassword"],
            "System", "Admin", Roles.Admin);
        // Optional: a plain account for trying out what an employee can see.
        await SeedAccountAsync(users, config["Seed:EmployeeEmail"], config["Seed:EmployeePassword"],
            "Sample", "Employee", Roles.Employee);
        await SeedAccountAsync(users, config["Seed:HrEmail"], config["Seed:HrPassword"],
            "Sample", "HR", Roles.HR);

        // Manager is not built in and grants no access by itself, so it is only made when asked for.
        var managerEmail = config["Seed:ManagerEmail"];
        var managerPassword = config["Seed:ManagerPassword"];
        if (!string.IsNullOrWhiteSpace(managerEmail) && !string.IsNullOrWhiteSpace(managerPassword))
        {
            const string manager = "Manager";
            if (!await roles.RoleExistsAsync(manager))
                Ensure(await roles.CreateAsync(new ApplicationRole { Name = manager }));

            await SeedAccountAsync(users, managerEmail, managerPassword, "Sample", "Manager", manager);
        }
    }

    /// <summary>Does nothing when a setting is missing or the email already has an account.</summary>
    private static async Task SeedAccountAsync(
        UserManager<ApplicationUser> users, string? email, string? password,
        string firstName, string lastName, string role)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return;

        if (await users.FindByEmailAsync(email) is not null)
            return;

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            FirstName = firstName,
            LastName = lastName
        };
        Ensure(await users.CreateAsync(user, password));
        Ensure(await users.AddToRoleAsync(user, role));
    }

    private static void Ensure(IdentityResult result)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(e => e.Description)));
    }
}
