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
public class GradesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly GradeService _gradeService;

    public GradesController(AppDbContext db, GradeService gradeService)
    {
        _db = db;
        _gradeService = gradeService;
    }

    private string GetUsername() => User.FindFirst(ClaimTypes.Name)?.Value ?? "";
    private string GetRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? "";

    // ─── GET /api/grades ───
    [HttpGet]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] string? courseCode)
    {
        var role = GetRole();
        var username = GetUsername();

        var q = _db.Grades.AsQueryable();

        // Teachers only see grades they created
        if (role == "Teacher")
            q = q.Where(g => g.GradedBy == username);

        if (!string.IsNullOrEmpty(status))
            q = q.Where(g => g.Status == status);
        if (!string.IsNullOrEmpty(courseCode))
            q = q.Where(g => g.CourseCode == courseCode);

        var list = await q.OrderByDescending(g => g.UpdatedAt)
            .Select(g => ToResponse(g)).ToListAsync();

        return Ok(new ApiResponse<List<GradeResponse>>(true, "OK", list));
    }

    // ─── GET /api/grades/{id} ───
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var grade = await _db.Grades.FindAsync(id);
        if (grade == null)
            return NotFound(new ApiResponse<object>(false, "Grade not found", null));

        var role = GetRole();
        var username = GetUsername();

        // Teachers can only see their own grades
        if (role == "Teacher" && grade.GradedBy != username)
            return Forbid();

        return Ok(new ApiResponse<GradeResponse>(true, "OK", ToResponse(grade)));
    }

    // ─── GET /api/grades/student/{studentId} ───
    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetByStudent(int studentId)
    {
        var role = GetRole();
        var username = GetUsername();

        var q = _db.Grades.Where(g => g.StudentId == studentId);

        // Students can only see published grades
        if (role == "Student")
            q = q.Where(g => g.Status == "Published");

        // Teachers only see their own graded entries
        if (role == "Teacher")
            q = q.Where(g => g.GradedBy == username);

        var list = await q.OrderByDescending(g => g.UpdatedAt)
            .Select(g => ToResponse(g)).ToListAsync();

        return Ok(new ApiResponse<List<GradeResponse>>(true, "OK", list));
    }

    // ─── POST /api/grades ─── (Teachers only)
    [HttpPost]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Create([FromBody] CreateGradeRequest req)
    {
        // Check for duplicate
        if (await _db.Grades.AnyAsync(g => g.EnrollmentId == req.EnrollmentId))
            return BadRequest(new ApiResponse<object>(false, "Grade record already exists for this enrollment", null));

        var username = GetUsername();

        var grade = new Models.Grade
        {
            EnrollmentId = req.EnrollmentId,
            StudentId = req.StudentId,
            SectionId = req.SectionId,
            StudentNumber = req.StudentNumber,
            StudentName = req.StudentName,
            CourseCode = req.CourseCode,
            CourseName = req.CourseName,
            SectionName = req.SectionName,
            Semester = req.Semester,
            AcademicYear = req.AcademicYear,
            GradedBy = username,
            Status = "Draft"
        };

        _db.Grades.Add(grade);
        await _db.SaveChangesAsync();

        return Created($"/api/grades/{grade.Id}",
            new ApiResponse<GradeResponse>(true, "Grade record created", ToResponse(grade)));
    }

    // ─── PUT /api/grades/{id} ─── (Teachers only)
    [HttpPut("{id}")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateGradeRequest req)
    {
        var grade = await _db.Grades.FindAsync(id);
        if (grade == null)
            return NotFound(new ApiResponse<object>(false, "Grade not found", null));

        var username = GetUsername();
        if (grade.GradedBy != username)
            return Forbid();

        if (grade.Status == "Published")
            return BadRequest(new ApiResponse<object>(false, "Cannot edit a published grade", null));

        // Validate grade values (1.0-5.0)
        if (!_gradeService.IsValidGrade(req.MidtermGrade))
            return BadRequest(new ApiResponse<object>(false, "Midterm grade must be between 1.0 and 5.0", null));
        if (!_gradeService.IsValidGrade(req.FinalGrade))
            return BadRequest(new ApiResponse<object>(false, "Final grade must be between 1.0 and 5.0", null));

        if (req.MidtermGrade.HasValue) grade.MidtermGrade = req.MidtermGrade;
        if (req.FinalGrade.HasValue) grade.FinalGrade = req.FinalGrade;
        if (req.Remarks != null) grade.Remarks = req.Remarks;

        // Recompute average
        grade.GradeAverage = _gradeService.ComputeAverage(grade.MidtermGrade, grade.FinalGrade);
        if (string.IsNullOrEmpty(req.Remarks))
            grade.Remarks = _gradeService.ComputeRemarks(grade.GradeAverage);

        grade.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new ApiResponse<GradeResponse>(true, "Grade updated", ToResponse(grade)));
    }

    // ─── PUT /api/grades/{id}/publish ─── (Teachers only)
    [HttpPut("{id}/publish")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> Publish(int id)
    {
        var grade = await _db.Grades.FindAsync(id);
        if (grade == null)
            return NotFound(new ApiResponse<object>(false, "Grade not found", null));

        var username = GetUsername();
        if (grade.GradedBy != username)
            return Forbid();

        if (!grade.MidtermGrade.HasValue && !grade.FinalGrade.HasValue)
            return BadRequest(new ApiResponse<object>(false, "Cannot publish without any grade entered", null));

        grade.Status = "Published";
        grade.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new ApiResponse<GradeResponse>(true, "Grade published", ToResponse(grade)));
    }

    // ─── DELETE /api/grades/{id} ─── (Admin only)
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var grade = await _db.Grades.FindAsync(id);
        if (grade == null)
            return NotFound(new ApiResponse<object>(false, "Grade not found", null));

        _db.Grades.Remove(grade);
        await _db.SaveChangesAsync();

        return Ok(new ApiResponse<object>(true, "Grade deleted", null));
    }

    // ─── Mapper ───
    private static GradeResponse ToResponse(Models.Grade g) => new(
        g.Id, g.EnrollmentId, g.StudentId, g.SectionId,
        g.StudentNumber, g.StudentName, g.CourseCode, g.CourseName,
        g.SectionName, g.Semester, g.AcademicYear,
        g.MidtermGrade, g.FinalGrade, g.GradeAverage,
        g.Remarks, g.GradedBy, g.Status,
        g.CreatedAt, g.UpdatedAt
    );
}
