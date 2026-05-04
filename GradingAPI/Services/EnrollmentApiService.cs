using System.Net.Http.Headers;
using System.Text.Json;
using GradingAPI.DTOs;

namespace GradingAPI.Services;

public class EnrollmentApiService
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
    private readonly JsonSerializerOptions _jsonOpts;

    public EnrollmentApiService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _baseUrl = config["EnrollmentApi:BaseUrl"]!.TrimEnd('/');
        _jsonOpts = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    }

    private void SetToken(string token)
    {
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
    }

    /// <summary>Fetch all enrollments from Enrollment API (Admin/Registrar only)</summary>
    public async Task<List<EnrollmentDataDto>> GetEnrollmentsAsync(string token)
    {
        SetToken(token);
        var res = await _http.GetAsync($"{_baseUrl}/api/enrollments");
        res.EnsureSuccessStatusCode();

        var body = await res.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<EnrollmentApiResponse<List<EnrollmentDataDto>>>(body, _jsonOpts);
        return result?.Data ?? new List<EnrollmentDataDto>();
    }

    /// <summary>Fetch enrollments for a specific student</summary>
    public async Task<List<EnrollmentDataDto>> GetStudentEnrollmentsAsync(string token, int studentId)
    {
        SetToken(token);
        var res = await _http.GetAsync($"{_baseUrl}/api/enrollments/student/{studentId}");
        res.EnsureSuccessStatusCode();

        var body = await res.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<EnrollmentApiResponse<List<EnrollmentDataDto>>>(body, _jsonOpts);
        return result?.Data ?? new List<EnrollmentDataDto>();
    }

    /// <summary>Fetch all courses from Enrollment API</summary>
    public async Task<List<CourseDataDto>> GetCoursesAsync(string token)
    {
        SetToken(token);
        var res = await _http.GetAsync($"{_baseUrl}/api/courses");
        res.EnsureSuccessStatusCode();

        var body = await res.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<EnrollmentApiResponse<List<CourseDataDto>>>(body, _jsonOpts);
        return result?.Data ?? new List<CourseDataDto>();
    }

    /// <summary>Fetch current user info from Enrollment API</summary>
    public async Task<UserDataDto?> GetCurrentUserAsync(string token)
    {
        SetToken(token);
        var res = await _http.GetAsync($"{_baseUrl}/api/auth/me");
        if (!res.IsSuccessStatusCode) return null;

        var body = await res.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<EnrollmentApiResponse<UserDataDto>>(body, _jsonOpts);
        return result?.Data;
    }
}
