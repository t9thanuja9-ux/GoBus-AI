/* GoBus-AI Member 6 Admin Console.
   Uses existing microservice APIs.
   Does not access other services' databases directly.
*/

const CFG = {
    user: 'http://localhost:8081/api',
    bus: 'http://localhost:8083/api',
    route: 'http://localhost:8082/api',
    payment: localStorage.getItem('gobusPaymentApi') || 'http://localhost:8084/api'
};

const token = () => localStorage.getItem('gobusToken');

const current = () => {
    try {
        return JSON.parse(localStorage.getItem('gobusUser') || 'null');
    } catch {
        return null;
    }
};

const $ = id => document.getElementById(id);

let cache = {
    users: null,
    buses: null,
    routes: null,
    payments: null
};

function notify(msg, error = false) {
    $('notice').textContent = msg;
    $('notice').className = 'notice show ' + (error ? 'error' : 'success');
}

async function api(base, path, opts = {}) {
    const headers = {
        'Accept': 'application/json',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.auth ? { Authorization: 'Bearer ' + token() } : {})
    };

    let response;

    try {
        response = await fetch(base + path, {
            ...opts,
            headers
        });
    } catch (error) {
        throw Error(
            'Cannot connect to ' + base +
            '. Check that the microservice is running and CORS is enabled.'
        );
    }

    const text = await response.text();

    let data;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (!response.ok) {
        throw Error(
            (data && data.message) || ('HTTP ' + response.status)
        );
    }

    return data;
}

function requireAdmin() {
    const user = current();

    if (!token() || !user || user.role !== 'ADMIN') {
        $('adminLogin').hidden = false;
        document.querySelector('main').hidden = true;
        document.querySelector('header').hidden = true;
        return false;
    }

    $('adminLogin').hidden = true;
    document.querySelector('header').hidden = false;
    document.querySelector('main').hidden = false;

    $('welcome').textContent =
        'Welcome, ' + (user.fullName || 'Administrator') +
        '. Manage GoBus-AI operations.';

    return true;
}

// Admin Login
$('adminLoginForm').addEventListener('submit', async event => {
    event.preventDefault();

    const button = $('adminLoginButton');
    const message = $('loginMessage');

    button.disabled = true;
    message.textContent = 'Signing in...';

    try {
        const response = await api(
            CFG.user,
            '/auth/login',
            {
                method: 'POST',
                body: JSON.stringify({
                    email: $('adminEmail').value.trim(),
                    password: $('adminPassword').value
                })
            }
        );

        if (!response || !response.token || !response.user) {
            throw Error(
                'The login response did not contain a token and user profile.'
            );
        }

        if (response.user.role !== 'ADMIN') {
            throw Error(
                'This account does not have the ADMIN role.'
            );
        }

        localStorage.setItem('gobusToken', response.token);
        localStorage.setItem(
            'gobusUser',
            JSON.stringify(response.user)
        );

        requireAdmin();

        showView(location.hash.slice(1) || 'dashboard');

        message.textContent = '';

    } catch (error) {
        message.textContent =
            error.message || 'Login failed. Check credentials and User Service.';
    } finally {
        button.disabled = false;
    }
});

// Safe value display
function safe(value) {
    return value === null || value === undefined || value === ''
        ? '—'
        : String(value);
}

function row(values) {
    return '<tr>' +
        values.map(value => '<td>' + safe(value) + '</td>').join('') +
        '</tr>';
}

// Navigation
function showView(name) {
    const allowedViews = [
        'dashboard',
        'users',
        'buses',
        'routes',
        'payments',
        'reports',
        'profile'
    ];

    if (!allowedViews.includes(name)) {
        name = 'dashboard';
    }

    document.querySelectorAll('.view').forEach(view => {
        view.classList.add('hidden');
    });

    $(name + 'View').classList.remove('hidden');

    document.querySelectorAll('[data-view]').forEach(link => {
        link.classList.toggle(
            'active',
            link.dataset.view === name
        );
    });

    $('pageTitle').textContent = {
        dashboard: 'Admin Dashboard',
        users: 'User Management',
        buses: 'Bus Management',
        routes: 'Route Management',
        payments: 'Payment Management',
        reports: 'Reports and Summary',
        profile: 'Admin Profile'
    }[name];

    location.hash = name;

    load(name);
}

// User Management
async function loadUsers() {
    const list = await api(
        CFG.user,
        '/admin/users',
        { auth: true }
    );

    if (!Array.isArray(list)) {
        throw Error('Invalid user data received from User Service.');
    }

    cache.users = list;

    $('usersRows').innerHTML = list.length
        ? list.map(user => `
            <tr>
                <td>${safe(user.id)}</td>
                <td>${safe(user.fullName)}</td>
                <td>${safe(user.email)}</td>
                <td>${safe(user.phone)}</td>
                <td>${safe(user.role)}</td>
                <td class="${user.active ? 'badge-active' : 'badge-disabled'}">
                    ${user.active ? 'Active' : 'Disabled'}
                </td>
                <td>
                    ${
                        user.id === current().id
                            ? 'Current admin'
                            : `
                                <button
                                    class="action-btn"
                                    data-status="${user.id}"
                                    data-active="${!user.active}">
                                    ${user.active ? 'Disable' : 'Enable'}
                                </button>

                                <button
                                    class="action-btn warn"
                                    data-delete="${user.id}"
                                    data-email="${encodeURIComponent(user.email)}">
                                    Delete
                                </button>
                            `
                    }
                </td>
            </tr>
        `).join('')
        : '<tr><td colspan="7">No users returned.</td></tr>';

    return list;
}

// Bus Management
async function loadBuses() {
    const list = await api(CFG.bus, '/buses');

    if (!Array.isArray(list)) {
        throw Error('Invalid bus data received from Bus Service.');
    }

    cache.buses = list;

    $('busesRows').innerHTML = list.length
        ? list.map(bus => row([
            bus.id,
            bus.busNumber || bus.registrationNumber || bus.number,
            bus.busType || bus.type,
            bus.totalCapacity || bus.capacity,
            bus.status,
            bus.available
        ])).join('')
        : '<tr><td colspan="6">No buses returned.</td></tr>';

    return list;
}

// Route Management
async function loadRoutes() {
    const list = await api(CFG.route, '/routes');

    if (!Array.isArray(list)) {
        throw Error('Invalid route data received from Route Service.');
    }

    cache.routes = list;

    $('routesRows').innerHTML = list.length
        ? list.map(route => row([
            route.id,
            route.routeId,
            route.startPoint,
            route.destination,
            route.distance,
            route.duration,
            route.fare
        ])).join('')
        : '<tr><td colspan="7">No routes returned.</td></tr>';

    return list;
}

// Payment Management
async function loadPayments() {
    const list = await api(CFG.payment, '/payments');

    if (!Array.isArray(list)) {
        throw Error('Invalid payment data received from Payment Service.');
    }

    cache.payments = list;

    $('paymentsRows').innerHTML = list.length
        ? list.map(payment => row([
            payment.id,
            payment.bookingId,
            payment.amount,
            payment.paymentMethod || payment.method,
            payment.paymentStatus || payment.status,
            payment.createdAt || payment.paymentDate
        ])).join('')
        : '<tr><td colspan="6">No payments returned.</td></tr>';

    return list;
}

// Admin Profile
async function loadProfile() {
    const user = await api(
        CFG.user,
        '/users/me',
        { auth: true }
    );

    $('profileName').textContent = safe(user.fullName);
    $('profileEmail').textContent = safe(user.email);
    $('profileRole').textContent = safe(user.role);
    $('profileId').textContent = safe(user.id);
}

// Dashboard
async function loadDashboard() {
    const jobs = [
        ['Users', () => api(CFG.user, '/admin/users', { auth: true })],
        ['Buses', () => api(CFG.bus, '/buses')],
        ['Routes', () => api(CFG.route, '/routes')],
        ['Payments', () => api(CFG.payment, '/payments')]
    ];

    const results = await Promise.allSettled(
        jobs.map(job => job[1]())
    );

    let html = '';

    results.forEach((result, index) => {
        const key = [
            'users',
            'buses',
            'routes',
            'payments'
        ][index];

        const count =
            result.status === 'fulfilled' &&
            Array.isArray(result.value)
                ? result.value.length
                : null;

        if (result.status === 'fulfilled') {
            cache[key] = result.value;

            $('stat' + key[0].toUpperCase() + key.slice(1))
                .textContent = count === null ? 'Available' : count;

            html += `
                <div class="service-item">
                    <strong>${jobs[index][0]} Service</strong>
                    <span>
                        Connected ·
                        ${count === null
                            ? 'Response received'
                            : count + ' records'}
                    </span>
                </div>
            `;
        } else {
            $('stat' + key[0].toUpperCase() + key.slice(1))
                .textContent = '—';

            html += `
                <div class="service-item">
                    <strong>${jobs[index][0]} Service</strong>
                    <span>Unavailable · ${safe(result.reason.message)}</span>
                </div>
            `;
        }
    });

    $('serviceStatus').innerHTML = html;

    $('connectionState').textContent =
        results.every(result => result.status === 'fulfilled')
            ? 'All APIs responding'
            : 'Some APIs unavailable';

    renderReport();
}

// Reports
function renderReport() {
    $('reportSummary').innerHTML = [
        ['Users', cache.users],
        ['Buses', cache.buses],
        ['Routes', cache.routes],
        ['Payments', cache.payments]
    ].map(([name, data]) => `
        <div class="report-item">
            <strong>${name}</strong>
            <span>
                ${Array.isArray(data)
                    ? data.length + ' records'
                    : 'Not retrieved'}
            </span>
        </div>
    `).join('');
}

// Page Loading
async function load(name) {
    $('notice').className = 'notice';

    try {
        if (name === 'dashboard') await loadDashboard();
        if (name === 'users') await loadUsers();
        if (name === 'buses') await loadBuses();
        if (name === 'routes') await loadRoutes();
        if (name === 'payments') await loadPayments();
        if (name === 'profile') await loadProfile();
        if (name === 'reports') renderReport();

    } catch (error) {
        notify(error.message, true);
    }
}

// Logout
$('logoutBtn').addEventListener('click', async () => {
    try {
        await api(
            CFG.user,
            '/auth/logout',
            { method: 'POST', auth: true }
        );
    } catch {
        // Local logout will continue if the API is unavailable.
    }

    localStorage.removeItem('gobusToken');
    localStorage.removeItem('gobusUser');

    document.querySelector('main').hidden = true;
    document.querySelector('header').hidden = true;

    $('adminLogin').hidden = false;
});

// Refresh
$('refreshBtn').addEventListener('click', () => {
    load(location.hash.slice(1) || 'dashboard');
});

// Navigation Events
document.querySelectorAll('[data-view]').forEach(link => {
    link.addEventListener('click', event => {
        event.preventDefault();
        showView(link.dataset.view);
    });
});

// Reload Buttons
document.querySelectorAll('[data-load]').forEach(button => {
    button.addEventListener('click', () => {
        load(button.dataset.load);
    });
});

// User Actions
$('usersRows').addEventListener('click', async event => {
    const statusButton = event.target.closest('[data-status]');
    const deleteButton = event.target.closest('[data-delete]');

    try {
        if (statusButton) {
            await api(
                CFG.user,
                `/admin/users/${statusButton.dataset.status}/status`,
                {
                    method: 'PATCH',
                    auth: true,
                    body: JSON.stringify({
                        active: statusButton.dataset.active === 'true'
                    })
                }
            );

            notify('User status updated successfully.');

            await loadUsers();
        }

        if (deleteButton && confirm(
            'Delete ' + decodeURIComponent(deleteButton.dataset.email) + '?'
        )) {
            await api(
                CFG.user,
                `/admin/users/${deleteButton.dataset.delete}`,
                {
                    method: 'DELETE',
                    auth: true
                }
            );

            notify('User deleted successfully.');

            await loadUsers();
        }

    } catch (error) {
        notify(error.message, true);
    }
});

// CSV Export
$('exportReport').addEventListener('click', () => {
    const lines = [
        ['Metric', 'Count'],
        ...['users', 'buses', 'routes', 'payments'].map(key => [
            key,
            Array.isArray(cache[key])
                ? cache[key].length
                : 'Not retrieved'
        ])
    ];

    const csv = lines.map(row =>
        row.map(value =>
            '"' + String(value).replaceAll('"', '""') + '"'
        ).join(',')
    ).join('\n');

    const blob = new Blob(
        [csv],
        { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'gobus-admin-summary.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

// Application Start
if (requireAdmin()) {
    showView(location.hash.slice(1) || 'dashboard');
}