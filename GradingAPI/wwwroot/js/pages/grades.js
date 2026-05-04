let allGrades = [];

async function loadGrades() {
    const content = document.getElementById('page-content');
    const actions = document.getElementById('page-actions');

    actions.innerHTML = '';

    content.innerHTML = '<div class="card"><div class="card-body"><div class="skeleton" style="height:200px"></div></div></div>';

    try {
        const res = await apiGet('grades');
        allGrades = res.data || [];
        renderGradesPage();
    } catch (err) {
        content.innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><h4>Unable to load grades</h4><p>' + err.message + '</p></div>';
    }
}

function renderGradesPage() {
    const content = document.getElementById('page-content');

    if (allGrades.length === 0) {
        content.innerHTML = `<div class="empty-state">
            <div class="icon">📝</div>
            <h4>No grades yet</h4>
            <p>Sync enrollments first to create grade records</p>
            ${hasRole('Admin','Teacher') ? '<button class="btn btn-primary" style="margin-top:12px" onclick="navigateTo(\'sync\')">🔄 Sync Enrollments</button>' : ''}
        </div>`;
        return;
    }

    content.innerHTML = `
    <div class="toolbar">
        <div class="toolbar-left">
            <div class="search-bar">
                <input type="text" class="form-control" id="grade-search" placeholder="Search student or course..." oninput="filterGrades()">
            </div>
            <select class="form-control" id="grade-status-filter" style="width:140px" onchange="filterGrades()">
                <option value="">All Status</option>
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
            </select>
        </div>
    </div>
    <div class="card">
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Student</th>
                        <th>Course</th>
                        <th>Section</th>
                        <th>Midterm</th>
                        <th>Final</th>
                        <th>Average</th>
                        <th>Remarks</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="grades-tbody"></tbody>
            </table>
        </div>
    </div>`;

    filterGrades();
}

function filterGrades() {
    const search = (document.getElementById('grade-search')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('grade-status-filter')?.value || '';

    let filtered = allGrades;
    if (search) {
        filtered = filtered.filter(g =>
            g.studentName.toLowerCase().includes(search) ||
            g.studentNumber.toLowerCase().includes(search) ||
            g.courseCode.toLowerCase().includes(search) ||
            g.courseName.toLowerCase().includes(search)
        );
    }
    if (statusFilter) {
        filtered = filtered.filter(g => g.status === statusFilter);
    }

    const tbody = document.getElementById('grades-tbody');
    if (!tbody) return;

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">No grades found</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(g => `
        <tr>
            <td>
                <div style="font-weight:500;color:var(--text-primary)">${g.studentName}</div>
                <div style="font-size:11px;color:var(--text-muted)">${g.studentNumber}</div>
            </td>
            <td>
                <div style="font-weight:500;color:var(--text-primary)">${g.courseCode}</div>
                <div style="font-size:11px;color:var(--text-muted)">${g.courseName}</div>
            </td>
            <td>${g.sectionName}</td>
            <td>${gradeDisplay(g.midtermGrade, g.gradeAverage)}</td>
            <td>${gradeDisplay(g.finalGrade, g.gradeAverage)}</td>
            <td>${gradeDisplay(g.gradeAverage, g.gradeAverage)}</td>
            <td>${remarksBadge(g.remarks)}</td>
            <td>${statusBadge(g.status)}</td>
            <td>
                <div style="display:flex;gap:4px">
                    ${g.status === 'Draft' && hasRole('Teacher') ? `
                        <button class="btn btn-secondary btn-sm" onclick="openEditGradeModal(${g.id})">✏️ Grade</button>
                        <button class="btn btn-success btn-sm" onclick="publishGrade(${g.id})">📤 Publish</button>
                    ` : ''}
                    ${g.status === 'Published' ? `
                        <button class="btn btn-secondary btn-sm" onclick="viewGradeDetail(${g.id})">👁️ View</button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

function openEditGradeModal(id) {
    const grade = allGrades.find(g => g.id === id);
    if (!grade) return;

    const bodyHtml = `
        <div style="margin-bottom:16px;padding:12px;background:var(--bg-glass);border-radius:var(--radius-sm)">
            <div style="font-weight:600;color:var(--text-primary)">${grade.studentName}</div>
            <div style="font-size:12px;color:var(--text-muted)">${grade.studentNumber} · ${grade.courseCode} — ${grade.courseName} · ${grade.sectionName}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px">${grade.semester} ${grade.academicYear}</div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label for="edit-midterm">Midterm Grade (1.0 – 5.0)</label>
                <input type="number" id="edit-midterm" class="form-control" min="1.0" max="5.0" step="0.25" value="${grade.midtermGrade ?? ''}" placeholder="e.g. 1.75">
            </div>
            <div class="form-group">
                <label for="edit-final">Final Grade (1.0 – 5.0)</label>
                <input type="number" id="edit-final" class="form-control" min="1.0" max="5.0" step="0.25" value="${grade.finalGrade ?? ''}" placeholder="e.g. 2.00">
            </div>
        </div>
        <div class="form-group">
            <label for="edit-remarks">Remarks</label>
            <select id="edit-remarks" class="form-control">
                <option value="">Auto-compute</option>
                <option value="Passed" ${grade.remarks === 'Passed' ? 'selected' : ''}>Passed</option>
                <option value="Failed" ${grade.remarks === 'Failed' ? 'selected' : ''}>Failed</option>
                <option value="INC" ${grade.remarks === 'INC' ? 'selected' : ''}>INC (Incomplete)</option>
                <option value="DRP" ${grade.remarks === 'DRP' ? 'selected' : ''}>DRP (Dropped)</option>
            </select>
        </div>
        <div style="padding:10px;background:var(--bg-glass);border-radius:var(--radius-sm);font-size:12px;color:var(--text-muted)">
            💡 Grade scale: 1.0 (highest) to 5.0 (lowest). Passing is ≤ 3.0. Average = 40% Midterm + 60% Final.
        </div>`;

    const footerHtml = `
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="saveGrade(${id})">Save Grade</button>`;

    openModal('Edit Grade', bodyHtml, footerHtml);
}

async function saveGrade(id) {
    const midterm = document.getElementById('edit-midterm').value;
    const final_ = document.getElementById('edit-final').value;
    const remarks = document.getElementById('edit-remarks').value;

    const body = {};
    if (midterm !== '') body.midtermGrade = parseFloat(midterm);
    if (final_ !== '') body.finalGrade = parseFloat(final_);
    body.remarks = remarks;

    try {
        await apiPut(`grades/${id}`, body);
        closeModal();
        toast('Grade saved successfully', 'success');
        loadGrades();
    } catch (err) {
        toast(err.message, 'error');
    }
}

async function publishGrade(id) {
    if (!confirm('Publish this grade? Students will be able to see it.')) return;

    try {
        await apiPut(`grades/${id}/publish`, {});
        toast('Grade published', 'success');
        loadGrades();
    } catch (err) {
        toast(err.message, 'error');
    }
}

function viewGradeDetail(id) {
    const grade = allGrades.find(g => g.id === id);
    if (!grade) return;

    const avgClass = grade.gradeAverage !== null && grade.gradeAverage <= 3.0 ? 'grade-passed' : 'grade-failed';

    const bodyHtml = `
        <div style="display:grid;gap:12px">
            <div style="padding:12px;background:var(--bg-glass);border-radius:var(--radius-sm)">
                <div style="font-weight:600;color:var(--text-primary);font-size:15px">${grade.studentName}</div>
                <div style="font-size:12px;color:var(--text-muted)">${grade.studentNumber}</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <div><span style="font-size:11px;color:var(--text-muted)">Course</span><br><strong>${grade.courseCode}</strong> ${grade.courseName}</div>
                <div><span style="font-size:11px;color:var(--text-muted)">Section</span><br><strong>${grade.sectionName}</strong></div>
                <div><span style="font-size:11px;color:var(--text-muted)">Period</span><br>${grade.semester} ${grade.academicYear}</div>
                <div><span style="font-size:11px;color:var(--text-muted)">Graded By</span><br>${grade.gradedBy}</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;text-align:center;padding:16px;background:var(--bg-glass);border-radius:var(--radius-sm)">
                <div>
                    <div style="font-size:11px;color:var(--text-muted)">Midterm</div>
                    <div style="font-size:24px;font-weight:700">${grade.midtermGrade?.toFixed(2) ?? '—'}</div>
                </div>
                <div>
                    <div style="font-size:11px;color:var(--text-muted)">Final</div>
                    <div style="font-size:24px;font-weight:700">${grade.finalGrade?.toFixed(2) ?? '—'}</div>
                </div>
                <div>
                    <div style="font-size:11px;color:var(--text-muted)">Average</div>
                    <div style="font-size:24px;font-weight:700" class="${avgClass}">${grade.gradeAverage?.toFixed(2) ?? '—'}</div>
                </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>Remarks: ${remarksBadge(grade.remarks)}</div>
                <div>Status: ${statusBadge(grade.status)}</div>
            </div>
        </div>`;

    openModal('Grade Details', bodyHtml, '<button class="btn btn-secondary" onclick="closeModal()">Close</button>');
}
