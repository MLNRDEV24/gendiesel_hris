using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace GendieselHRIS.Api.Common.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Position> Positions => Set<Position>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<ManpowerForm> ManpowerForms => Set<ManpowerForm>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>(user =>
        {
            user.Property(u => u.FirstName).HasMaxLength(100).IsRequired();
            user.Property(u => u.LastName).HasMaxLength(100).IsRequired();
        });

        builder.Entity<Department>(department =>
        {
            department.Property(d => d.Name).HasMaxLength(100).IsRequired();
            department.Property(d => d.Description).HasMaxLength(500);
            department.HasIndex(d => d.Name).IsUnique();
        });

        builder.Entity<Position>(position =>
        {
            position.Property(p => p.Name).HasMaxLength(100).IsRequired();
            position.Property(p => p.Description).HasMaxLength(500);
            position.HasIndex(p => p.Name).IsUnique();
        });

        builder.Entity<ManpowerForm>(form =>
        {
            form.Property(f => f.JobTitle).HasMaxLength(150).IsRequired();
            form.Property(f => f.Description).HasMaxLength(2000);
            // Stored as text so the table stays readable and reordering the enum is safe.
            form.Property(f => f.Status).HasConversion<string>().HasMaxLength(20);
        });

        builder.Entity<Employee>(employee =>
        {
            employee.Property(e => e.EmployeeNumber).HasMaxLength(20).IsRequired();
            employee.Property(e => e.FirstName).HasMaxLength(100).IsRequired();
            employee.Property(e => e.LastName).HasMaxLength(100).IsRequired();
            employee.Property(e => e.Email).HasMaxLength(256).IsRequired();
            employee.HasIndex(e => e.EmployeeNumber).IsUnique();
            employee.HasIndex(e => e.Email).IsUnique();
            employee.HasOne(e => e.Department)
                .WithMany()
                .HasForeignKey(e => e.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);
            employee.HasOne(e => e.Position)
                .WithMany()
                .HasForeignKey(e => e.PositionId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        base.ConfigureConventions(configurationBuilder);
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampAuditFields();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampAuditFields();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void StampAuditFields()
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries<IAuditable>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.DateCreated = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.DateUpdated = now;
                entry.Property(e => e.DateCreated).IsModified = false;
            }
        }
    }

    // SQL Server datetime2 drops the kind; mark values as UTC so JSON includes the "Z".
    private sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
        value => value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
