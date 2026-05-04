using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GradingAPI.Models;

public class Grade
{
    public int Id { get; set; }

    // ─── Enrollment reference (from external system) ───
    public int EnrollmentId { get; set; }
    public int StudentId { get; set; }
    public int SectionId { get; set; }

    // ─── Cached display data from Enrollment system ───
    [MaxLength(20)]
    public string StudentNumber { get; set; } = string.Empty;

    [MaxLength(100)]
    public string StudentName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string CourseCode { get; set; } = string.Empty;

    [MaxLength(100)]
    public string CourseName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string SectionName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string Semester { get; set; } = string.Empty;

    [MaxLength(20)]
    public string AcademicYear { get; set; } = string.Empty;

    // ─── Grade values (1.0 – 5.0 scale) ───
    [Column(TypeName = "decimal(3,2)")]
    public decimal? MidtermGrade { get; set; }

    [Column(TypeName = "decimal(3,2)")]
    public decimal? FinalGrade { get; set; }

    [Column(TypeName = "decimal(3,2)")]
    public decimal? GradeAverage { get; set; }

    [MaxLength(10)]
    public string Remarks { get; set; } = string.Empty; // Passed, Failed, INC, DRP

    // ─── Metadata ───
    [MaxLength(50)]
    public string GradedBy { get; set; } = string.Empty; // Teacher username from JWT

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Draft"; // Draft, Published

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
