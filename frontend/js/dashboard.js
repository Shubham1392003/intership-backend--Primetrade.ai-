// Dashboard Logic

if (!api.accessToken || !api.user) {
    window.location.href = 'index.html';
  }
  
  let currentSection = 'tasks';
  let currentPage = 1;
  const limit = 12;
  
  // Initialization
  document.addEventListener('DOMContentLoaded', () => {
    // Set user info
    document.getElementById('nav-avatar').textContent = api.user.name.charAt(0).toUpperCase();
    document.getElementById('nav-name').textContent = api.user.name;
    const roleBadge = document.getElementById('nav-role');
    roleBadge.textContent = api.user.role;
    roleBadge.className = `user-role-badge role-${api.user.role}`;
  
    // Show admin options if admin
    if (api.user.role === 'admin') {
      document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
    }
  
    loadTasks();
  });
  
  // Navigation
  function showSection(sectionId) {
    currentSection = sectionId;
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelector(`.nav-item[data-section="${sectionId}"]`).classList.add('active');
  
    document.querySelectorAll('.section').forEach(el => el.classList.add('hidden'));
    document.getElementById(`section-${sectionId}`).classList.remove('hidden');
  
    if (sectionId === 'tasks') {
      loadTasks();
    } else if (sectionId === 'stats') {
      loadStats();
    } else if (sectionId === 'users' && api.user.role === 'admin') {
      loadUsers();
    }
  }
  
  function handleLogout() {
    api.logout();
  }
  
  // Tasks Logic
  let debounceTimer;
  function debouncedLoad() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentPage = 1;
      loadTasks();
    }, 400);
  }
  
  async function loadTasks(page = currentPage) {
    currentPage = page;
    const grid = document.getElementById('task-grid');
    grid.innerHTML = '<div class="loading-spinner">Loading tasks…</div>';
  
    const params = {
      page,
      limit,
      search: document.getElementById('filter-search').value,
      status: document.getElementById('filter-status').value,
      priority: document.getElementById('filter-priority').value,
    };
  
    try {
      const res = await api.getTasks(params);
      const tasks = res.data;
      const meta = res.meta;
      
      document.getElementById('task-count-label').textContent = `Showing page ${meta.page} of ${meta.totalPages} (${meta.total} total)`;
      
      if (tasks.length === 0) {
        grid.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">✦</div>
            <h3>Zero Missions Active</h3>
            <p>Your workspace is empty. Create a new task to initiate the process.</p>
          </div>
        `;
      } else {
        grid.innerHTML = tasks.map(t => createTaskCard(t)).join('');
      }
      
      renderPagination(meta);
  
    } catch (err) {
      grid.innerHTML = `<div class="empty-state"><p class="toast error">${err.message}</p></div>`;
      showToast(err.message, 'error');
    }
  }
  
  function createTaskCard(task) {
    const priorityIcon = task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢';
    const dueDateText = task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date';
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
    
    // Admin context info
    let adminInfo = '';
    if (api.user.role === 'admin' && task.user_name) {
      adminInfo = `<div style="font-size: 0.7rem; color: var(--accent-2); margin-top: 8px;">👤 ${task.user_name}</div>`;
    }
  
    return `
      <div class="task-card priority-${task.priority}">
        <div class="task-card-header">
          <div class="task-title">${task.title}</div>
          <div class="task-actions">
            <button class="btn-icon" onclick='openTaskModal(${JSON.stringify(task).replace(/'/g, "&#39;")})' title="Edit">✏️</button>
            <button class="btn-icon" onclick="deleteTask('${task.id}')" title="Delete">🗑️</button>
          </div>
        </div>
        <div class="task-desc">${task.description || '<i>No description provided.</i>'}</div>
        <div class="task-meta">
          <span class="status-badge status-${task.status}">${task.status.replace('_', ' ')}</span>
          <span class="priority-badge">${priorityIcon} ${task.priority}</span>
          <span class="due-date ${isOverdue ? 'overdue' : ''}">📅 ${dueDateText}</span>
        </div>
        ${adminInfo}
      </div>
    `;
  }
  
  function renderPagination(meta) {
    const container = document.getElementById('pagination');
    if (meta.totalPages <= 1) {
      container.classList.add('hidden');
      return;
    }
    
    container.classList.remove('hidden');
    let html = '';
    
    if (meta.hasPrevPage) {
      html += `<button class="page-btn" onclick="loadTasks(${meta.page - 1})">← Prev</button>`;
    }
    
    for (let i = 1; i <= meta.totalPages; i++) {
      html += `<button class="page-btn ${i === meta.page ? 'active' : ''}" onclick="loadTasks(${i})">${i}</button>`;
    }
    
    if (meta.hasNextPage) {
        html += `<button class="page-btn" onclick="loadTasks(${meta.page + 1})">Next →</button>`;
    }
    
    container.innerHTML = html;
  }
  
  // Task Modal Logic
  function openTaskModal(task = null) {
    const modal = document.getElementById('task-modal');
    modal.classList.remove('hidden');
    document.getElementById('task-form').reset();
    
    if (task) {
      document.getElementById('modal-title').textContent = 'Edit Task';
      document.getElementById('task-id').value = task.id;
      document.getElementById('task-title').value = task.title;
      document.getElementById('task-desc').value = task.description || '';
      document.getElementById('task-status').value = task.status;
      document.getElementById('task-priority').value = task.priority;
      if (task.due_date) {
        document.getElementById('task-due').value = task.due_date.split('T')[0];
      }
      document.getElementById('task-submit-btn').textContent = 'Save Changes';
    } else {
      document.getElementById('modal-title').textContent = 'New Task';
      document.getElementById('task-id').value = '';
      document.getElementById('task-submit-btn').textContent = 'Create Task';
    }
  }
  
  function closeTaskModal() {
    document.getElementById('task-modal').classList.add('hidden');
  }
  
  function closeModalOnBackdrop(e) {
    if (e.target.id === 'task-modal') closeTaskModal();
  }
  
  async function handleTaskSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('task-id').value;
    const taskData = {
      title: document.getElementById('task-title').value,
      description: document.getElementById('task-desc').value,
      status: document.getElementById('task-status').value,
      priority: document.getElementById('task-priority').value,
      due_date: document.getElementById('task-due').value || null
    };
  
    try {
      if (id) {
        await api.updateTask(id, taskData);
        showToast('Task updated successfully', 'success');
      } else {
        await api.createTask(taskData);
        showToast('Task created successfully', 'success');
      }
      closeTaskModal();
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
  
  async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.deleteTask(id);
      showToast('Task deleted', 'success');
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
  
  // Placeholder logic for Stats (Aggregating current tasks)
  async function loadStats() {
    const grid = document.getElementById('stats-grid');
    grid.innerHTML = '<div class="loading-spinner">Aggregating stats…</div>';
    
    try {
      const res = await api.getTasks({ limit: 1000 }); // fetch relatively large batch for simple stats
      const tasks = res.data;
      
      const total = tasks.length;
      const completed = tasks.filter(t => t.status === 'completed').length;
      const pending = tasks.filter(t => t.status === 'pending').length;
      const highPriority = tasks.filter(t => t.priority === 'high').length;
      
      grid.innerHTML = `
        <div class="stat-card">
          <div class="stat-value">${total}</div>
          <div class="stat-label">Total Tasks</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: var(--green);">${completed}</div>
          <div class="stat-label">Completed</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: var(--yellow);">${pending}</div>
          <div class="stat-label">Pending</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="color: var(--red);">${highPriority}</div>
          <div class="stat-label">High Priority</div>
        </div>
      `;
    } catch (e) {
      grid.innerHTML = `<div class="empty-state">Could not load stats</div>`;
    }
  }
  
  // Users Management (Admin)
  async function loadUsers() {
    const tbody = document.getElementById('users-tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="loading-spinner">Loading users…</td></tr>';
    
    try {
      const res = await api.getUsers({ limit: 50 });
      if (res.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users found.</td></tr>';
        return;
      }
      
      tbody.innerHTML = res.data.map(user => `
        <tr>
          <td>${user.name}</td>
          <td>${user.email}</td>
          <td><span class="user-role-badge role-${user.role}">${user.role}</span></td>
          <td>${user.is_active ? '🟢 Active' : '🔴 Inactive'}</td>
          <td>${new Date(user.created_at).toLocaleDateString()}</td>
          <td>
            ${api.user.id !== user.id ? `
              <select onchange="updateUserRole('${user.id}', this.value)" style="padding: 4px; border-radius: 4px; background: rgba(255,255,255,0.1); border: none; color: white;">
                <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
              </select>
            ` : '<i>You</i>'}
          </td>
        </tr>
      `).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${err.message}</td></tr>`;
    }
  }
  
  async function updateUserRole(userId, newRole) {
    try {
      await api.updateUserRole(userId, newRole);
      showToast('User role updated', 'success');
      loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
      loadUsers(); // revert UI change
    }
  }
