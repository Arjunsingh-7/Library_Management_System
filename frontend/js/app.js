// ── STATE ─────────────────────────────────────────────────────────────────────
let selectedIssueUserId = null;
let selectedIssueBookId = null;
let userSearchTimeout   = null;
let bookSearchTimeout   = null;

// ── NAVIGATION ───────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        const page = link.dataset.page;
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        link.classList.add('active');
        document.getElementById('page-' + page).classList.add('active');
        loadPage(page);
    });
});

function loadPage(page) {
    switch (page) {
        case 'dashboard':   loadDashboard();  break;
        case 'books':       loadBooks();       break;
        case 'users':       loadUsers();       break;
        case 'issued-list': loadIssuedList();  break;
        case 'overdue':     loadOverdue();     break;
        case 'issue':       resetIssueForm();  break;
        case 'return':      resetReturnForm(); break;
    }
}

// ── DASHBOARD ────────────────────────────────────────────────────────────────
async function loadDashboard() {
    try {
        const stats = await IssueAPI.dashboard();
        document.getElementById('stat-total-books').textContent = stats.totalBooks;
        document.getElementById('stat-available').textContent   = stats.availableBooks;
        document.getElementById('stat-total-users').textContent = stats.totalUsers;
        document.getElementById('stat-issued').textContent      = stats.currentlyIssued;
        document.getElementById('stat-overdue').textContent     = stats.overdueBooks;
    } catch(e) { showToast('Could not load dashboard stats', 'error'); }

    try {
        const issues = await IssueAPI.getActive();
        const recent = issues.slice(0, 8);
        document.getElementById('recent-issues-table').innerHTML =
            recent.length ? renderIssueTable(recent, false) : emptyState('No active issues');
    } catch(e) { /* silent */ }
}

// ── BOOKS ────────────────────────────────────────────────────────────────────
async function loadBooks() {
    document.getElementById('books-table-container').innerHTML = loader();
    try {
        const books = await BookAPI.getAll();
        renderBooksTable(books);
    } catch(e) { showToast(e.message, 'error'); }
}

function renderBooksTable(books) {
    if (!books.length) {
        document.getElementById('books-table-container').innerHTML = emptyState('No books found. Add your first book!');
        return;
    }
    const rows = books.map(b => `
        <tr>
            <td>${b.bookId}</td>
            <td><strong>${esc(b.title)}</strong><br><small style="color:#64748b">${esc(b.author)}</small></td>
            <td>${esc(b.isbn)}</td>
            <td><span class="badge badge-blue">${esc(b.category)}</span></td>
            <td>${b.quantity}</td>
            <td>${availBadge(b.availableQuantity)}</td>
            <td>
                <button class="btn-icon" title="Edit" onclick="editBook(${b.bookId})">✏️</button>
                <button class="btn-icon" title="Delete" onclick="confirmDelete('book', ${b.bookId})">🗑️</button>
            </td>
        </tr>`).join('');

    document.getElementById('books-table-container').innerHTML = `
        <div class="table-wrap">
        <table>
            <thead><tr>
                <th>ID</th><th>Title / Author</th><th>ISBN</th>
                <th>Category</th><th>Total</th><th>Available</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table></div>`;
}

async function searchBooks() {
    const kw = document.getElementById('book-search').value.trim();
    if (!kw) { loadBooks(); return; }
    clearTimeout(bookSearchTimeout);
    bookSearchTimeout = setTimeout(async () => {
        try {
            const books = await BookAPI.search(kw);
            renderBooksTable(books);
        } catch(e) { showToast(e.message, 'error'); }
    }, 350);
}

async function filterBooksByCategory() {
    const cat = document.getElementById('book-category-filter').value;
    if (!cat) { loadBooks(); return; }
    try {
        const books = await BookAPI.getByCategory(cat);
        renderBooksTable(books);
    } catch(e) { showToast(e.message, 'error'); }
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function clearBookForm() {
    ['book-id','book-title','book-author','book-isbn','book-publisher','book-desc'].forEach(id => {
        document.getElementById(id).value = '';
    });
    document.getElementById('book-qty').value  = '';
    document.getElementById('book-year').value = '';
    document.getElementById('book-cat').value  = '';
    document.getElementById('book-modal-title').textContent = 'Add Book';
}

async function editBook(id) {
    try {
        const b = await BookAPI.getById(id);
        document.getElementById('book-modal-title').textContent = 'Edit Book';
        document.getElementById('book-id').value        = b.bookId;
        document.getElementById('book-title').value     = b.title;
        document.getElementById('book-author').value    = b.author;
        document.getElementById('book-isbn').value      = b.isbn;
        document.getElementById('book-cat').value       = b.category;
        document.getElementById('book-qty').value       = b.quantity;
        document.getElementById('book-publisher').value = b.publisher || '';
        document.getElementById('book-year').value      = b.publicationYear || '';
        document.getElementById('book-desc').value      = b.description || '';
        openModal('book-modal');
    } catch(e) { showToast(e.message, 'error'); }
}

async function saveBook() {
    const id    = document.getElementById('book-id').value;
    const title = document.getElementById('book-title').value.trim();
    const author= document.getElementById('book-author').value.trim();
    const isbn  = document.getElementById('book-isbn').value.trim();
    const cat   = document.getElementById('book-cat').value;
    const qty   = parseInt(document.getElementById('book-qty').value);

    if (!title || !author || !isbn || !cat || !qty) {
        showToast('Please fill all required fields', 'error'); return;
    }

    const payload = {
        title, author, isbn, category: cat, quantity: qty,
        publisher:       document.getElementById('book-publisher').value.trim() || null,
        publicationYear: parseInt(document.getElementById('book-year').value) || null,
        description:     document.getElementById('book-desc').value.trim() || null
    };

    try {
        if (id) {
            await BookAPI.update(id, payload);
            showToast('Book updated successfully', 'success');
        } else {
            await BookAPI.create(payload);
            showToast('Book added successfully', 'success');
        }
        closeModal('book-modal');
        clearBookForm();
        loadBooks();
    } catch(e) { showToast(e.message, 'error'); }
}

// ── USERS ────────────────────────────────────────────────────────────────────
async function loadUsers() {
    document.getElementById('users-table-container').innerHTML = loader();
    try {
        const users = await UserAPI.getAll();
        renderUsersTable(users);
    } catch(e) { showToast(e.message, 'error'); }
}

function renderUsersTable(users) {
    if (!users.length) {
        document.getElementById('users-table-container').innerHTML = emptyState('No members found. Add your first member!');
        return;
    }
    const rows = users.map(u => `
        <tr>
            <td>${u.userId}</td>
            <td><strong>${esc(u.name)}</strong></td>
            <td>${esc(u.email)}</td>
            <td>${u.phone || '—'}</td>
            <td><span class="badge badge-blue">${u.role}</span></td>
            <td><code style="font-size:12px">${u.membershipId}</code></td>
            <td>
                <button class="btn-icon" title="Edit" onclick="editUser(${u.userId})">✏️</button>
                <button class="btn-icon" title="Delete" onclick="confirmDelete('user', ${u.userId})">🗑️</button>
                <button class="btn-icon" title="View Issues" onclick="viewUserIssues(${u.userId})">📋</button>
            </td>
        </tr>`).join('');

    document.getElementById('users-table-container').innerHTML = `
        <div class="table-wrap">
        <table>
            <thead><tr>
                <th>ID</th><th>Name</th><th>Email</th><th>Phone</th>
                <th>Role</th><th>Membership ID</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table></div>`;
}

async function searchUsers() {
    const kw = document.getElementById('user-search').value.trim();
    if (!kw) { loadUsers(); return; }
    clearTimeout(userSearchTimeout);
    userSearchTimeout = setTimeout(async () => {
        try {
            const users = await UserAPI.search(kw);
            renderUsersTable(users);
        } catch(e) { showToast(e.message, 'error'); }
    }, 350);
}

async function filterUsersByRole() {
    const role = document.getElementById('user-role-filter').value;
    if (!role) { loadUsers(); return; }
    try {
        const users = await UserAPI.getByRole(role);
        renderUsersTable(users);
    } catch(e) { showToast(e.message, 'error'); }
}

function clearUserForm() {
    ['user-id','user-name','user-email','user-phone','user-address'].forEach(id => {
        document.getElementById(id).value = '';
    });
    document.getElementById('user-role').value = '';
    document.getElementById('user-modal-title').textContent = 'Add Member';
}

async function editUser(id) {
    try {
        const u = await UserAPI.getById(id);
        document.getElementById('user-modal-title').textContent = 'Edit Member';
        document.getElementById('user-id').value      = u.userId;
        document.getElementById('user-name').value    = u.name;
        document.getElementById('user-email').value   = u.email;
        document.getElementById('user-phone').value   = u.phone || '';
        document.getElementById('user-role').value    = u.role;
        document.getElementById('user-address').value = u.address || '';
        openModal('user-modal');
    } catch(e) { showToast(e.message, 'error'); }
}

async function saveUser() {
    const id    = document.getElementById('user-id').value;
    const name  = document.getElementById('user-name').value.trim();
    const email = document.getElementById('user-email').value.trim();
    const role  = document.getElementById('user-role').value;

    if (!name || !email || !role) {
        showToast('Please fill all required fields', 'error'); return;
    }

    const payload = {
        name, email, role,
        phone:   document.getElementById('user-phone').value.trim() || null,
        address: document.getElementById('user-address').value.trim() || null
    };

    try {
        if (id) {
            await UserAPI.update(id, payload);
            showToast('Member updated successfully', 'success');
        } else {
            await UserAPI.create(payload);
            showToast('Member registered successfully', 'success');
        }
        closeModal('user-modal');
        clearUserForm();
        loadUsers();
    } catch(e) { showToast(e.message, 'error'); }
}

// ── ISSUE BOOK ────────────────────────────────────────────────────────────────
function resetIssueForm() {
    selectedIssueUserId = null;
    selectedIssueBookId = null;
    document.getElementById('issue-user-search').value = '';
    document.getElementById('issue-book-search').value = '';
    document.getElementById('issue-due-date').value    = '';
    document.getElementById('issue-remarks').value     = '';
    document.getElementById('issue-user-results').classList.add('hidden');
    document.getElementById('issue-book-results').classList.add('hidden');
    document.getElementById('issue-user-selected').classList.add('hidden');
    document.getElementById('issue-book-selected').classList.add('hidden');
}

async function searchIssueUser() {
    const kw = document.getElementById('issue-user-search').value.trim();
    const el = document.getElementById('issue-user-results');
    if (!kw) { el.classList.add('hidden'); return; }
    try {
        const users = await UserAPI.search(kw);
        el.innerHTML = users.slice(0,6).map(u => `
            <div class="autocomplete-item" onclick="selectIssueUser(${u.userId}, '${esc(u.name)}', '${u.membershipId}')">
                <strong>${esc(u.name)}</strong> — ${u.membershipId} (${u.role})
            </div>`).join('') || '<div class="autocomplete-item" style="color:#94a3b8">No members found</div>';
        el.classList.remove('hidden');
    } catch(e) { /* silent */ }
}

function selectIssueUser(id, name, mid) {
    selectedIssueUserId = id;
    document.getElementById('issue-user-search').value = '';
    document.getElementById('issue-user-results').classList.add('hidden');
    const badge = document.getElementById('issue-user-selected');
    badge.innerHTML = `👤 <strong>${esc(name)}</strong> — ${mid} <button class="btn-icon" style="font-size:12px" onclick="clearIssueUser()">✕</button>`;
    badge.classList.remove('hidden');
}
function clearIssueUser() {
    selectedIssueUserId = null;
    document.getElementById('issue-user-selected').classList.add('hidden');
}

async function searchIssueBook() {
    const kw = document.getElementById('issue-book-search').value.trim();
    const el = document.getElementById('issue-book-results');
    if (!kw) { el.classList.add('hidden'); return; }
    try {
        const books = await BookAPI.search(kw);
        const avail = books.filter(b => b.availableQuantity > 0);
        el.innerHTML = avail.slice(0,6).map(b => `
            <div class="autocomplete-item" onclick="selectIssueBook(${b.bookId}, '${esc(b.title)}', '${esc(b.author)}')">
                <strong>${esc(b.title)}</strong> — ${esc(b.author)} &nbsp;<span class="badge badge-green">${b.availableQuantity} avail.</span>
            </div>`).join('') || '<div class="autocomplete-item" style="color:#94a3b8">No available books found</div>';
        el.classList.remove('hidden');
    } catch(e) { /* silent */ }
}

function selectIssueBook(id, title, author) {
    selectedIssueBookId = id;
    document.getElementById('issue-book-search').value = '';
    document.getElementById('issue-book-results').classList.add('hidden');
    const badge = document.getElementById('issue-book-selected');
    badge.innerHTML = `📖 <strong>${esc(title)}</strong> by ${esc(author)} <button class="btn-icon" style="font-size:12px" onclick="clearIssueBook()">✕</button>`;
    badge.classList.remove('hidden');
}
function clearIssueBook() {
    selectedIssueBookId = null;
    document.getElementById('issue-book-selected').classList.add('hidden');
}

async function submitIssue() {
    if (!selectedIssueUserId) { showToast('Please select a member', 'error'); return; }
    if (!selectedIssueBookId) { showToast('Please select a book', 'error'); return; }

    const payload = {
        userId:  selectedIssueUserId,
        bookId:  selectedIssueBookId,
        dueDate: document.getElementById('issue-due-date').value || null,
        remarks: document.getElementById('issue-remarks').value.trim() || null
    };

    try {
        await IssueAPI.issue(payload);
        showToast('Book issued successfully!', 'success');
        resetIssueForm();
    } catch(e) { showToast(e.message, 'error'); }
}

// ── RETURN BOOK ───────────────────────────────────────────────────────────────
function resetReturnForm() {
    document.getElementById('return-issue-id').value = '';
    document.getElementById('return-remarks').value  = '';
    document.getElementById('return-issue-details').classList.add('hidden');
}

async function lookupIssue() {
    const id  = document.getElementById('return-issue-id').value.trim();
    const box = document.getElementById('return-issue-details');
    if (!id) { showToast('Enter an issue ID', 'error'); return; }
    try {
        const issue = await IssueAPI.getById(id);
        const overdue = new Date() > new Date(issue.dueDate);
        box.innerHTML = `
            <strong>Issue #${issue.issueId}</strong><br>
            📖 Book: <strong>${esc(issue.book.title)}</strong><br>
            👤 Member: <strong>${esc(issue.user.name)}</strong> (${issue.user.membershipId})<br>
            📅 Issued: ${issue.issueDate} &nbsp; Due: <span style="color:${overdue?'#ef4444':'#22c55e'}">${issue.dueDate}</span><br>
            Status: ${statusBadge(issue.status)}
            ${overdue && issue.status !== 'RETURNED' ? `<br>⚠️ <strong style="color:#ef4444">Overdue fine will be calculated on return</strong>` : ''}`;
        box.classList.remove('hidden');
    } catch(e) { showToast(e.message, 'error'); box.classList.add('hidden'); }
}

async function submitReturn() {
    const id = document.getElementById('return-issue-id').value.trim();
    if (!id) { showToast('Enter an issue ID first', 'error'); return; }

    const payload = {
        issueId: parseInt(id),
        remarks: document.getElementById('return-remarks').value.trim() || null
    };

    try {
        const result = await IssueAPI.returnBook(payload);
        const fine = result.fineAmount > 0
            ? ` Fine collected: ₹${result.fineAmount}`
            : '';
        showToast(`Book returned successfully!${fine}`, 'success');
        resetReturnForm();
    } catch(e) { showToast(e.message, 'error'); }
}

// ── ISSUED LIST ───────────────────────────────────────────────────────────────
async function loadIssuedList() {
    document.getElementById('issued-table-container').innerHTML = loader();
    try {
        const issues = await IssueAPI.getActive();
        document.getElementById('issued-table-container').innerHTML =
            issues.length ? renderIssueTable(issues, true)
                          : emptyState('No books currently issued');
    } catch(e) { showToast(e.message, 'error'); }
}

async function loadOverdue() {
    document.getElementById('overdue-table-container').innerHTML = loader();
    try {
        const issues = await IssueAPI.getOverdue();
        document.getElementById('overdue-table-container').innerHTML =
            issues.length ? renderIssueTable(issues, true)
                          : emptyState('🎉 No overdue books!');
    } catch(e) { showToast(e.message, 'error'); }
}

function renderIssueTable(issues, showFine) {
    const rows = issues.map(i => {
        const overdue = new Date() > new Date(i.dueDate) && i.status !== 'RETURNED';
        return `<tr>
            <td>${i.issueId}</td>
            <td>${esc(i.book.title)}<br><small style="color:#64748b">${esc(i.book.isbn)}</small></td>
            <td>${esc(i.user.name)}<br><small style="color:#64748b">${i.user.membershipId}</small></td>
            <td>${i.issueDate}</td>
            <td style="color:${overdue?'#ef4444':'inherit'}">${i.dueDate}</td>
            <td>${i.returnDate || '—'}</td>
            <td>${statusBadge(i.status)}</td>
            ${showFine ? `<td>${i.fineAmount > 0 ? `<span style="color:#ef4444">₹${i.fineAmount}</span>` : '—'}</td>` : ''}
        </tr>`;
    }).join('');

    return `<div class="table-wrap"><table>
        <thead><tr>
            <th>Issue ID</th><th>Book</th><th>Member</th>
            <th>Issue Date</th><th>Due Date</th><th>Return Date</th><th>Status</th>
            ${showFine ? '<th>Fine</th>' : ''}
        </tr></thead>
        <tbody>${rows}</tbody>
    </table></div>`;
}

async function viewUserIssues(userId) {
    try {
        const issues = await IssueAPI.getByUser(userId);
        const user   = await UserAPI.getById(userId);
        alert(`Issue history for ${user.name}: ${issues.length} records.\n\nSwitch to "Issued Records" for full details.`);
    } catch(e) { showToast(e.message, 'error'); }
}

// ── DELETE CONFIRMATION ───────────────────────────────────────────────────────
function confirmDelete(type, id) {
    const msg = type === 'book' ? 'Are you sure you want to delete this book?'
                                : 'Are you sure you want to delete this member?';
    document.getElementById('confirm-message').textContent = msg;
    const btn = document.getElementById('confirm-action-btn');
    btn.onclick = async () => {
        try {
            if (type === 'book') { await BookAPI.delete(id); showToast('Book deleted', 'success'); loadBooks(); }
            else                 { await UserAPI.delete(id); showToast('Member deleted', 'success'); loadUsers(); }
            closeModal('confirm-modal');
        } catch(e) { showToast(e.message, 'error'); closeModal('confirm-modal'); }
    };
    openModal('confirm-modal');
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function esc(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function availBadge(qty) {
    if (qty <= 0) return `<span class="badge badge-red">Out of Stock</span>`;
    if (qty <= 2) return `<span class="badge badge-orange">${qty} left</span>`;
    return `<span class="badge badge-green">${qty} available</span>`;
}

function statusBadge(status) {
    const map = {
        ISSUED:   'badge-blue',
        RETURNED: 'badge-green',
        OVERDUE:  'badge-red'
    };
    return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}

function loader() {
    return `<div class="loader">Loading…</div>`;
}

function emptyState(msg) {
    return `<div class="empty-state"><div class="empty-icon">📭</div>${msg}</div>`;
}

function showToast(msg, type = 'info') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className   = `toast ${type}`;
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3500);
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.classList.add('hidden');
    });
});

// ── INIT ──────────────────────────────────────────────────────────────────────
loadDashboard();
