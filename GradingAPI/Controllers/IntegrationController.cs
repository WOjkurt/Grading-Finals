using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GradingAPI.Data;
using GradingAPI.DTOs;
using GradingAPI.Services;
using System.Security.Claims;

namespace GradingAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class IntegrationController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly EnrollmentApiService _enrollmentApi;

    public IntegrationController(AppDbContext db, EnrollmentApiService enrollmentApi)
    {
        _db = db;
        _enrollmentApi = enrollmentApi;
    }

    private string GetToken()
    {
        var auth = HttpContext.Request.Headers["Authorization"].FirstOrDefault();
        return auth?.Replace("Bearer ", "") ?? "";
    }

    private string GetUsername() => User.FindFirst(ClaimTypes.Name)?.Value ?? "";
    private string GetRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? "";

    // ─── GET /api/integration/enrollments ───
    // Proxy: fetch enrollments from Enrollment API
    [HttpGet("enrollments")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> GetEnrollments()
    {
        try
        {
            var token = GetToken();
            var enrollments = await _enrollmentApi.GetEnrollmentsAsync(token);

            // Only return approved enrollments (ready for grading)
            var approved = enrollments.Where(e => e.Status == "Approved").ToList();

            return Ok(new ApiResponse<List<EnrollmentDataDto>>(true, "OK", approved));
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, new ApiResponse<object>(false,
                $"Failed to connect to Enrollment system: {ex.Message}", null));
        }
    }

    // ─── GET /api/integration/courses ───
    // Proxy: fetch courses from Enrollment API
    [HttpGet("courses")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> GetCourses()
    {
        try
        {
            var token = GetToken();
            var courses = await _enrollmentApi.GetCoursesAsync(token);
            return Ok(new ApiResponse<List<CourseDataDto>>(true, "OK", courses));
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, new ApiResponse<object>(false,
                $"Failed to connect to Enrollment system: {ex.Message}", null));
        }
    }

    // ─── POST /api/integration/sync ───
    // Sync approved enrollments → create grade records
    [HttpPost("sync")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> SyncEnrollments()
    {
        try
        {
            var token = GetToken();
            var username = GetUsername();
            var enrollments = await _enrollmentApi.GetEnrollmentsAsync(token);

            // Only sync approved enrollments
            var approved = enrollments.Where(e => e.Status == "Approved").ToList();

            // Get existing enrollment IDs to avoid duplicates
            var existingIds = await _db.Grades.Select(g => g.EnrollmentId).ToListAsync();

            var newGrades = new List<Models.Grade>();
            foreach (var e in approved)
            {
                if (existingIds.Contains(e.Id)) continue;

                newGrades.Add(new Models.Grade
                {
                    EnrollmentId = e.Id,
                    StudentId = e.StudentId,
                    SectionId = e.SectionId,
                    StudentNumber = e.StudentNumber,
                    StudentName = e.StudentName,
                    CourseCode = e.CourseCode,
                    CourseName = e.CourseName,
                    SectionName = e.SectionName,
                    Semester = e.Semester,
                    AcademicYear = e.AcademicYear,
                    GradedBy = username,
                    Status = "Draft"
                });
            }

            if (newGrades.Count > 0)
            {
                _db.Grades.AddRange(newGrades);
                await _db.SaveChangesAsync();
            }

            return Ok(new ApiResponse<object>(true,
                $"Synced {newGrades.Count} new enrollment(s). {existingIds.Count} already existed.", new { synced = newGrades.Count, existing = existingIds.Count }));
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, new ApiResponse<object>(false,
                $"Failed to connect to Enrollment system: {ex.Message}", null));
        }
    }
}
