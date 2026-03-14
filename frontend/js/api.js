// ── API CONFIGURATION ────────────────────────────────────────────────────────
const BASE_URL = 'http://localhost:8080/api';

async function request(method, path, body = null) {
    const opts = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(BASE_URL + path, opts);
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(err.message || `HTTP ${res.status}`);
    }
    if (res.status === 204) return null;
    return res.json();
}

// ── BOOK APIS ────────────────────────────────────────────────────────────────
const BookAPI = {
    getAll:        ()          => request('GET',    '/books'),
    getById:       (id)        => request('GET',    `/books/${id}`),
    search:        (keyword)   => request('GET',    `/books/search?keyword=${encodeURIComponent(keyword)}`),
    getAvailable:  ()          => request('GET',    '/books/available'),
    getByCategory: (cat)       => request('GET',    `/books/category/${encodeURIComponent(cat)}`),
    create:        (book)      => request('POST',   '/books', book),
    update:        (id, book)  => request('PUT',    `/books/${id}`, book),
    delete:        (id)        => request('DELETE', `/books/${id}`)
};

// ── USER APIS ────────────────────────────────────────────────────────────────
const UserAPI = {
    getAll:    ()         => request('GET',    '/users'),
    getById:   (id)       => request('GET',    `/users/${id}`),
    search:    (keyword)  => request('GET',    `/users/search?keyword=${encodeURIComponent(keyword)}`),
    getByRole: (role)     => request('GET',    `/users/role/${role}`),
    create:    (user)     => request('POST',   '/users', user),
    update:    (id, user) => request('PUT',    `/users/${id}`, user),
    delete:    (id)       => request('DELETE', `/users/${id}`)
};

// ── ISSUE APIS ───────────────────────────────────────────────────────────────
const IssueAPI = {
    getAll:      ()       => request('GET',  '/issues'),
    getById:     (id)     => request('GET',  `/issues/${id}`),
    getActive:   ()       => request('GET',  '/issues/active'),
    getOverdue:  ()       => request('GET',  '/issues/overdue'),
    getByUser:   (userId) => request('GET',  `/issues/user/${userId}`),
    issue:       (data)   => request('POST', '/issue-book', data),
    returnBook:  (data)   => request('POST', '/return-book', data),
    dashboard:   ()       => request('GET',  '/dashboard')
};
