using Microsoft.EntityFrameworkCore;
using GradingAPI.Models;

namespace GradingAPI.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Grade> Grades => Set<Grade>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Grade>(e =>
        {
            // One grade per enrollment
            e.HasIndex(g => g.EnrollmentId).IsUnique();

            // Query indexes
            e.HasIndex(g => g.StudentId);
            e.HasIndex(g => g.SectionId);
            e.HasIndex(g => g.Status);
            e.HasIndex(g => g.GradedBy);
        });
    }
}
