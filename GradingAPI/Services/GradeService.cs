namespace GradingAPI.Services;

public class GradeService
{
    /// <summary>
    /// Compute average from midterm and final grades.
    /// Weighted: Midterm 40%, Final 60%.
    /// </summary>
    public decimal? ComputeAverage(decimal? midterm, decimal? final_)
    {
        if (midterm.HasValue && final_.HasValue)
            return Math.Round(midterm.Value * 0.4m + final_.Value * 0.6m, 2);
        if (midterm.HasValue) return midterm.Value;
        if (final_.HasValue) return final_.Value;
        return null;
    }

    /// <summary>
    /// Determine remarks based on grade average.
    /// 1.0 (best) to 3.0 = Passed, 3.1-5.0 = Failed, 5.0 = Failed.
    /// </summary>
    public string ComputeRemarks(decimal? average)
    {
        if (!average.HasValue) return string.Empty;
        return average.Value <= 3.00m ? "Passed" : "Failed";
    }

    /// <summary>
    /// Validate that a grade value is within the 1.0-5.0 scale.
    /// </summary>
    public bool IsValidGrade(decimal? grade)
    {
        if (!grade.HasValue) return true; // null is OK (not yet graded)
        return grade.Value >= 1.0m && grade.Value <= 5.0m;
    }
}
