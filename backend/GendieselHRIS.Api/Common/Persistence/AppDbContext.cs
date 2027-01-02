using GendieselHRIS.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Common.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>(options)
{
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Position> Positions => Set<Position>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<ManpowerForm> ManpowerForms => Set<ManpowerForm>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<LeaveType> LeaveTypes => Set<LeaveType>();
    public DbSet<Onboarding> Onboardings => Set<Onboarding>();
    public DbSet<Page> Pages => Set<Page>();
    public DbSet<LeaveBalance> LeaveBalances => Set<LeaveBalance>();
    public DbSet<LeaveRequestForm> LeaveRequestForms => Set<LeaveRequestForm>();
    public DbSet<LeaveDate> LeaveDates => Set<LeaveDate>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // PostgreSQL compares text case-sensitively. These columns must treat "HR" and "hr" as the same.
        const string ignoreCase = "ignore_case";
        builder.HasCollation(ignoreCase, locale: "und-u-ks-level2", provider: "icu", deterministic: false);

        builder.Entity<ApplicationUser>(user =>
        {
            user.Property(u => u.FirstName).HasMaxLength(100).IsRequired();
            user.Property(u => u.LastName).HasMaxLength(100).IsRequired();
        });

        builder.Entity<ApplicationRole>(role => role.Property(r => r.Description).HasMaxLength(500));

        builder.Entity<Department>(department =>
        {
            department.Property(d => d.Name).HasMaxLength(100).IsRequired().UseCollation(ignoreCase);
            department.Property(d => d.Description).HasMaxLength(500);
            department.HasIndex(d => d.Name).IsUnique();
        });

        builder.Entity<Position>(position =>
        {
            position.Property(p => p.Name).HasMaxLength(100).IsRequired().UseCollation(ignoreCase);
            position.Property(p => p.Description).HasMaxLength(500);
            position.HasIndex(p => p.Name).IsUnique();
            position.HasOne(p => p.Department)
                .WithMany()
                .HasForeignKey(p => p.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LeaveType>(leaveType =>
        {
            leaveType.Property(l => l.Title).HasMaxLength(100).IsRequired().UseCollation(ignoreCase);
            leaveType.HasIndex(l => l.Title).IsUnique();
        });

        builder.Entity<LeaveBalance>(balance =>
        {
            balance.Property(b => b.AvailableBalance).HasPrecision(5, 2);
            balance.HasIndex(b => new { b.EmployeeId, b.LeaveTypeId }).IsUnique();
            balance.HasOne(b => b.Employee).WithMany().HasForeignKey(b => b.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            balance.HasOne(b => b.LeaveType).WithMany().HasForeignKey(b => b.LeaveTypeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LeaveRequestForm>(form =>
        {
            form.Property(f => f.Status).HasMaxLength(20).IsRequired();
            form.Property(f => f.Notes).HasMaxLength(1000);
            form.HasOne(f => f.Employee).WithMany().HasForeignKey(f => f.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            form.HasOne(f => f.LeaveType).WithMany().HasForeignKey(f => f.LeaveTypeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LeaveDate>(date =>
        {
            date.Property(d => d.Status).HasMaxLength(20).IsRequired();
            date.Property(d => d.Notes).HasMaxLength(500);
            date.HasIndex(d => new { d.LeaveRequestFormId, d.Date }).IsUnique();
            date.HasOne(d => d.LeaveRequestForm).WithMany(f => f.Dates).HasForeignKey(d => d.LeaveRequestFormId);
            date.HasOne<LeaveBalance>().WithMany().HasForeignKey(d => d.ChargedBalanceId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Notification>(notification =>
        {
            notification.Property(n => n.Message).HasMaxLength(500).IsRequired();
            notification.HasOne(n => n.Employee).WithMany().HasForeignKey(n => n.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            notification.HasOne(n => n.LeaveRequestForm).WithMany().HasForeignKey(n => n.LeaveRequestFormId);
        });

        builder.Entity<Onboarding>(onboarding =>
        {
            onboarding.Property(o => o.DocumentTitle).HasMaxLength(100).IsRequired().UseCollation(ignoreCase);
            onboarding.HasIndex(o => o.DocumentTitle).IsUnique();
        });

        builder.Entity<Page>(page =>
        {
            page.Property(p => p.Path).HasMaxLength(100).IsRequired();
            page.HasIndex(p => p.Path).IsUnique();
        });

        builder.Entity<AuditLog>(log =>
        {
            log.Property(a => a.Action).HasMaxLength(10).IsRequired();
            log.Property(a => a.Method).HasMaxLength(10).IsRequired();
            log.Property(a => a.Path).HasMaxLength(500).IsRequired();
            log.Property(a => a.UserEmail).HasMaxLength(256);
            log.HasIndex(a => a.DateCreated);
        });

        builder.Entity<ManpowerForm>(form =>
        {
            form.Property(f => f.JobTitle).HasMaxLength(150).IsRequired();
            form.Property(f => f.Description).HasMaxLength(2000);
            form.Property(f => f.AnnualSalaryBudget).HasPrecision(14, 2);
            // Stored as text so the table stays readable and reordering the enum is safe.
            form.Property(f => f.Status).HasConversion<string>().HasMaxLength(20);
        });

        builder.Entity<Employee>(employee =>
        {
            employee.HasOne(e => e.Manager)
                .WithMany()
                .HasForeignKey(e => e.ManagerId)
                .OnDelete(DeleteBehavior.Restrict);
            employee.ToTable(table => table.HasCheckConstraint("CK_Employees_ManagerId", "\"ManagerId\" <> \"Id\""));
            employee.Property(e => e.EmployeeNumber).HasMaxLength(20).IsRequired().UseCollation(ignoreCase);
            employee.Property(e => e.FirstName).HasMaxLength(100).IsRequired();
            employee.Property(e => e.LastName).HasMaxLength(100).IsRequired();
            employee.Property(e => e.Email).HasMaxLength(256).IsRequired().UseCollation(ignoreCase);
            employee.Property(e => e.PhoneNumber).HasMaxLength(30).IsRequired();
            employee.HasIndex(e => e.EmployeeNumber).IsUnique();
            employee.HasIndex(e => e.Email).IsUnique();
            // Computed and stored by PostgreSQL, so it can never disagree with UserId.
            employee.Property(e => e.WithAccount).HasComputedColumnSql("\"UserId\" IS NOT NULL", stored: true);
            // One-to-one, so the database refuses a second employee for the same account.
            employee.HasOne(e => e.User)
                .WithOne()
                .HasForeignKey<Employee>(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);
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
}
