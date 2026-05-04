// ─── API Client (Grading System) ───
const GRADING_API = '';
const ENROLLMENT_API = 'http://localhost:5000';

function getToken() { return localStorage.getItem('grading_jwt_token'); }
function setToken(token) { localStorage.setItem('grading_jwt_token', token); }
function clearToken() { localStorage.removeItem('grading_jwt_token'); localStorage.removeItem('grading_user_data'); }
function getUser() { try { return JSON.parse(localStorage.getItem('grading_user_data')); } catch { return null; } }
function setUser(data) { localStorage.setItem('grading_user_data', JSON.stringify(data)); }

// ─── Grading API calls ───
async function api(endpoint, options = {}) {
    const url = `${GRADING_API}/api/${endpoint}`;
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
        const res = await fetch(url, { ...options, headers: { ...headers, ...options.headers } });
        if (res.status === 401) { clearToken(); showLogin(); throw new Error('Unauthorized'); }
        if (res.status === 403) { toast('Access denied', 'error'); throw new Error('Forbidden'); }
        const data = await res.json();
        if (!res.ok && !data.success) throw new Error(data.message || 'Request failed');
        return data;
    } catch (err) {
        if (err.message !== 'Unauthorized' && err.message !== 'Forbidden') {
            console.error('API Error:', err);
        }
        throw err;
    }
}

async function apiGet(endpoint) { return api(endpoint); }
async function apiPost(endpoint, body) { return api(endpoint, { method: 'POST', body: JSON.stringify(body) }); }
async function apiPut(endpoint, body) { return api(endpoint, { method: 'PUT', body: JSON.stringify(body) }); }
async function apiDelete(endpoint) { return api(endpoint, { method: 'DELETE' }); }

// ─── Enrollment API calls (cross-system, login only) ───
async function enrollmentLogin(username, password) {
    const res = await fetch(`${ENROLLMENT_API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message || 'Login failed');
    return data;
}
