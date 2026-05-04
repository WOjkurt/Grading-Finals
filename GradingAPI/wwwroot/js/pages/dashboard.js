async function loadDashboard() {
    const content = document.getElementById('page-content');
    content.innerHTML = '<div class="stats-grid">' +
        '<div class="stat-card"><div class="stat-icon teal">📝</div><div class="stat-value skeleton" style="width:60px;height:32px"></div><div class="stat-label">Total Grades</div></div>' +
        '<div class="stat-card"><div class="stat-icon green">✅</div><div class="stat-value skeleton" style="width:60px;height:32px"></div><div class="stat-label">Published</div></div>' +
        '<div class="stat-card"><div class="stat-icon orange">📋</div><div class="stat-value skeleton" style="width:60px;height:32px"></div><div class="stat-label">Draft</div></div>' +
        '<div class="stat-card"><div class="stat-icon blue">📊</div><div class="stat-value skeleton" style="width:60px;height:32px"></div><div class="stat-label">Avg Grade</div></div>' +
    '</div>';

    try {
        const res = await apiGet('grades');
        const grades = res.data || [];

        const total = grades.length;
        const published = grades.filter(g => g.status === 'Published').length;
        const draft = grades.filter(g => g.status === 'Draft').length;
        const graded = grades.filter(g => g.gradeAverage !== null);
        const avgGrade = graded.length > 0
            ? (graded.reduce((sum, g) => sum + g.gradeAverage, 0) / graded.length).toFixed(2)
            : '—';
        const passed = graded.filter(g => g.gradeAverage <= 3.0).length;
        const failed = graded.filter(g => g.gradeAverage > 3.0).length;

        content.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-icon teal">📝</div><div class="stat-value">${total}</div><div class="stat-label">Total Grades</div></div>
            <div class="stat-card"><div class="stat-icon green">✅</div><div class="stat-value">${published}</div><div class="stat-label">Published</div></div>
            <div class="stat-card"><div class="stat-icon orange">📋</div><div class="stat-value">${draft}</div><div class="stat-label">Draft</div></div>
            <div class="stat-card"><div class="stat-icon blue">📊</div><div class="stat-value">${avgGrade}</div><div class="stat-label">Average Grade</div></div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
            <div class="card">
                <div class="card-header"><h3>Grade Summary</h3></div>
                <div class="card-body">
                    <div style="display:flex;gap:24px">
                        <div>
                            <div style="font-size:32px;font-weight:700;color:var(--success)">${passed}</div>
                            <div style="font-size:12px;color:var(--text-muted)">Passed (≤ 3.0)</div>
                        </div>
                        <div>
                            <div style="font-size:32px;font-weight:700;color:var(--danger)">${failed}</div>
                            <div style="font-size:12px;color:var(--text-muted)">Failed (> 3.0)</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="card">
                <div class="card-header"><h3>Quick Actions</h3></div>
                <div class="card-body" style="display:flex;gap:8px;flex-wrap:wrap">
                    <button class="btn btn-primary" onclick="navigateTo('grades')">📝 Manage Grades</button>
                    ${hasRole('Admin','Teacher') ? '<button class="btn btn-secondary" onclick="navigateTo(\'sync\')">🔄 Sync Enrollments</button>' : ''}
                </div>
            </div>
        </div>

        ${draft > 0 ? `<div class="card"><div class="card-body" style="display:flex;align-items:center;gap:12px">
            <span style="font-size:24px">⚠️</span>
            <div><strong>${draft} draft grade(s)</strong><br><span style="color:var(--text-muted);font-size:12px">Review and publish in the Grades page</span></div>
            <button class="btn btn-primary btn-sm" onclick="navigateTo('grades')" style="margin-left:auto">Review</button>
        </div></div>` : ''}

        <div class="card" style="margin-top:16px">
            <div class="card-header"><h3>Integration Status</h3></div>
            <div class="card-body">
                <div class="integration-badge"><span class="dot"></span> Connected to Enrollment System</div>
                <p style="color:var(--text-muted);font-size:12px;margin-top:8px">Grades are linked to enrollments via JWT token integration</p>
            </div>
        </div>`;
    } catch (err) {
        content.innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><h4>Unable to load dashboard</h4><p>' + err.message + '</p></div>';
    }
}
