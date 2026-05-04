// ─── App Core ───
let currentPage = 'dashboard';

// ─── Init ───
document.addEventListener('DOMContentLoaded', () => {
    if (getToken()) { showApp(); } else { showLogin(); }
});

// ─── Auth (login via Enrollment API) ───
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.className = 'login-error';
    const btn = document.getElementById('login-btn');
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
        const res = await enrollmentLogin(
            document.getElementById('login-username').value,
            document.getElementById('login-password').value
        );
        setToken(res.data.token);
        setUser(res.data);
        showApp();
    } catch (err) {
        errEl.textContent = err.message || 'Login failed';
        errEl.className = 'login-error show';
    } finally {
        btn.textContent = 'Sign In';
        btn.disabled = false;
    }
});

function showLogin() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('app-shell').style.display = 'none';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').className = 'login-error';
}

function showApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-shell').style.display = 'flex';

    const user = getUser();
    if (user) {
        document.getElementById('user-name').textContent = user.username;
        document.getElementById('user-role').textContent = user.role;
        document.getElementById('user-avatar').textContent = user.username.charAt(0).toUpperCase();

        // Show integration nav for Admin/Teacher
        const integrationNav = document.getElementById('integration-nav');
        integrationNav.style.display = (user.role === 'Admin' || user.role === 'Teacher') ? 'block' : 'none';
    }

    navigateTo('dashboard');
}

function logout() {
    clearToken();
    showLogin();
    toast('Signed out', 'info');
}

// ─── Navigation ───
function navigateTo(page) {
    currentPage = page;

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.page === page);
    });

    // Update title
    const titles = {
        dashboard: 'Dashboard',
        grades: 'Grade Management',
        sync: 'Sync Enrollments'
    };
    document.getElementById('page-title').textContent = titles[page] || page;
    document.getElementById('page-actions').innerHTML = '';

    // Load page
    const loaders = {
        dashboard: loadDashboard,
        grades: loadGrades,
        sync: loadSync
    };

    if (loaders[page]) loaders[page]();
}

// ─── Toast ───
function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}

// ─── Modal ───
function openModal(title, bodyHtml, footerHtml = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
}

// ─── Helpers ───
function hasRole(...roles) {
    const user = getUser();
    return user && roles.includes(user.role);
}

function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusBadge(status) {
    const map = { Draft: 'warning', Published: 'success' };
    return `<span class="badge badge-${map[status] || 'info'}">${status}</span>`;
}

function gradeDisplay(value, average) {
    if (value === null || value === undefined) return '<span class="grade-cell grade-pending">—</span>';
    const cls = (average !== null && average !== undefined && average <= 3.0) ? 'grade-passed' : 'grade-failed';
    return `<span class="grade-cell ${cls}">${Number(value).toFixed(2)}</span>`;
}

function remarksBadge(remarks) {
    if (!remarks) return '<span class="grade-cell grade-pending">—</span>';
    const map = { Passed: 'success', Failed: 'danger', INC: 'warning', DRP: 'info' };
    return `<span class="badge badge-${map[remarks] || 'info'}">${remarks}</span>`;
}
