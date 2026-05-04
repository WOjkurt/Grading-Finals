namespace GradingAPI.DTOs;

// ──── Grade ────
public record GradeResponse(
    int Id,
    int EnrollmentId,
    int StudentId,
    int SectionId,
    string StudentNumber,
    string StudentName,
    string CourseCode,
    string CourseName,
    string SectionName,
    string Semester,
    string AcademicYear,
    decimal? MidtermGrade,
    decimal? FinalGrade,
    decimal? GradeAverage,
    string Remarks,
    string GradedBy,
    string Status,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateGradeRequest(
    int EnrollmentId,
    int StudentId,
    int SectionId,
    string StudentNumber,
    string StudentName,
    string CourseCode,
    string CourseName,
    string SectionName,
    string Semester,
    string AcademicYear
);

public record UpdateGradeRequest(
    decimal? MidtermGrade,
    decimal? FinalGrade,
    string? Remarks
);

public record PublishGradeRequest(bool Publish = true);

// ──── Enrollment API response DTOs (for deserialization) ────
public record EnrollmentApiResponse<T>(bool Success, string Message, T? Data);

public record EnrollmentDataDto(
    int Id,
    int StudentId,
    string StudentNumber,
    string StudentName,
    int SectionId,
    string SectionName,
    string CourseCode,
    string CourseName,
    int AcademicPeriodId,
    string Semester,
    string AcademicYear,
    string Status,
    DateTime EnrolledAt
);

public record CourseDataDto(
    int Id,
    string CourseCode,
    string CourseName,
    string Description,
    int Units,
    string Department,
    int SectionCount,
    DateTime CreatedAt
);

public record UserDataDto(
    int Id,
    string Username,
    string Email,
    string FirstName,
    string LastName,
    string Role,
    bool IsActive,
    DateTime CreatedAt
);

// ──── Common ────
public record ApiResponse<T>(bool Success, string Message, T? Data);
