async function loadSync() {
    const content = document.getElementById('page-content');

    content.innerHTML = `
    <div class="sync-status">
        <div class="sync-icon">🔗</div>
        <div class="sync-info">
            <strong>Enrollment System Integration</strong>
            <span>Fetch approved enrollments and create grade records</span>
        </div>
        <div class="integration-badge"><span class="dot"></span> Connected</div>
    </div>
    <div class="card" style="margin-bottom:16px">
        <div class="card-header">
            <h3>Approved Enrollments from Enrollment System</h3>
            <div style="display:flex;gap:8px">
                <button class="btn btn-secondary btn-sm" onclick="loadSync()">🔄 Refresh</button>
                <button class="btn btn-primary btn-sm" id="sync-btn" onclick="syncEnrollments()">⬇️ Sync to Grades</button>
            </div>
        </div>
        <div class="card-body" id="enrollment-list">
            <div style="text-align:center;padding:24px"><span class="spinner"></span> Fetching from Enrollment System...</div>
        </div>
    </div>
    <div class="card">
        <div class="card-header"><h3>How Integration Works</h3></div>
        <div class="card-body" style="color:var(--text-secondary);font-size:13px;line-height:1.8">
            <ol style="padding-left:20px">
                <li><strong>Login</strong> — You sign in with your Enrollment System credentials. The JWT token is shared.</li>
                <li><strong>Fetch</strong> — This page calls the Enrollment API (port 5000) via your JWT token to retrieve approved enrollments.</li>
                <li><strong>Sync</strong> — Click "Sync to Grades" to create draft grade records for each approved enrollment.</li>
                <li><strong>Grade</strong> — Go to the Grades page to enter midterm/final grades (1.0–5.0 scale).</li>
                <li><strong>Publish</strong> — Publish grades so students can view them.</li>
            </ol>
        </div>
    </div>`;

    // Load enrollments from Enrollment API via integration endpoint
    try {
        const res = await apiGet('integration/enrollments');
        const enrollments = res.data || [];
        renderEnrollments(enrollments);
    } catch (err) {
        document.getElementById('enrollment-list').innerHTML = `
            <div class="empty-state">
                <div class="icon">⚠️</div>
                <h4>Cannot reach Enrollment System</h4>
                <p>${err.message}</p>
                <p style="margin-top:8px;font-size:12px;color:var(--text-muted)">Make sure the Enrollment API is running on port 5000</p>
            </div>`;
    }
}

function renderEnrollments(enrollments) {
    const el = document.getElementById('enrollment-list');

    if (enrollments.length === 0) {
        el.innerHTML = `<div class="empty-state">
            <div class="icon">📋</div>
            <h4>No approved enrollments found</h4>
            <p>Approve enrollments in the Enrollment System first</p>
        </div>`;
        return;
    }

    el.innerHTML = `
    <div style="margin-bottom:12px;font-size:12px;color:var(--text-muted)">${enrollments.length} approved enrollment(s) found</div>
    <div class="table-container">
        <table>
            <thead>
                <tr>
                    <th>Enrollment ID</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Section</th>
                    <th>Period</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${enrollments.map(e => `
                    <tr>
                        <td>#${e.id}</td>
                        <td>
                            <div style="font-weight:500;color:var(--text-primary)">${e.studentName}</div>
                            <div style="font-size:11px;color:var(--text-muted)">${e.studentNumber}</div>
                        </td>
                        <td>
                            <div style="font-weight:500;color:var(--text-primary)">${e.courseCode}</div>
                            <div style="font-size:11px;color:var(--text-muted)">${e.courseName}</div>
                        </td>
                        <td>${e.sectionName}</td>
                        <td>${e.semester} ${e.academicYear}</td>
                        <td><span class="badge badge-success">Approved</span></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    </div>`;
}

async function syncEnrollments() {
    const btn = document.getElementById('sync-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Syncing...';

    try {
        const res = await apiPost('integration/sync');
        toast(res.message, 'success');
        btn.innerHTML = '✅ Synced!';
        setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = '⬇️ Sync to Grades';
        }, 2000);

        // Reload enrollment list
        loadSync();
    } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = '⬇️ Sync to Grades';
    }
}
