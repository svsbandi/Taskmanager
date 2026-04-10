// State variables
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'All'; // All, Active, Completed
let currentCategory = 'All'; // All, Work, Personal, etc.
let currentSort = 'default';

// DOM Elements
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const addTaskBtn = document.getElementById('add-task-btn');
const taskModal = document.getElementById('task-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelTaskBtn = document.getElementById('cancel-task-btn');
const taskForm = document.getElementById('task-form');
const currentViewTitle = document.getElementById('current-view-title');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const clearDataBtn = document.getElementById('clear-data-btn');

// Stats Elements
const countAll = document.getElementById('count-all');
const countActive = document.getElementById('count-active');
const countCompleted = document.getElementById('count-completed');
const statTotal = document.getElementById('stat-total');
const statCompleted = document.getElementById('stat-completed');
const statPending = document.getElementById('stat-pending');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    updateStats();
    setupEventListeners();
});

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    updateStats();
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function setupEventListeners() {
    // Modal controls
    addTaskBtn.addEventListener('click', () => openModal());
    closeModalBtn.addEventListener('click', closeModal);
    cancelTaskBtn.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
    });

    // Close modal on outside click
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) closeModal();
    });

    // Form submission
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveFormData();
    });

    // Filters (Sidebar Navigation)
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            currentFilter = item.getAttribute('data-filter');
            currentViewTitle.textContent = currentCategory === 'All' 
                ? `${currentFilter} Tasks` 
                : `${currentCategory} - ${currentFilter}`;
            renderTasks();
        });
    });

    // Categories (Sidebar Chips)
    document.querySelectorAll('.cat-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            
            currentCategory = chip.getAttribute('data-category');
            currentViewTitle.textContent = currentCategory === 'All' 
                ? `${currentFilter} Tasks` 
                : `${currentCategory} - ${currentFilter}`;
            renderTasks();
        });
    });

    // Search
    searchInput.addEventListener('input', () => {
        renderTasks();
    });

    // Sort
    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderTasks();
    });

    // Clear Data
    clearDataBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete all tasks? This cannot be undone.')) {
            tasks = [];
            saveTasks();
            renderTasks();
        }
    });
}

function openModal(task = null) {
    document.getElementById('modal-title').textContent = task ? 'Edit Task' : 'Create New Task';
    
    if (task) {
        document.getElementById('task-id').value = task.id;
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-desc').value = task.description || '';
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-category').value = task.category;
        document.getElementById('task-due-date').value = task.dueDate || '';
    } else {
        taskForm.reset();
        document.getElementById('task-id').value = '';
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('task-due-date').value = '';
    }
    
    taskModal.classList.add('active');
    document.getElementById('task-title').focus();
}

function closeModal() {
    taskModal.classList.remove('active');
    taskForm.reset();
}

function saveFormData() {
    const id = document.getElementById('task-id').value;
    const titleInput = document.getElementById('task-title');
    const title = titleInput.value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const priority = document.getElementById('task-priority').value;
    const category = document.getElementById('task-category').value;
    const dueDate = document.getElementById('task-due-date').value;

    if (!title) {
        titleInput.classList.add('error');
        titleInput.focus();
        showToast('Please enter a task title', 'error');
        return;
    }
    titleInput.classList.remove('error');

    if (id) {
        // Update existing task
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], title, description, priority, category, dueDate, updatedAt: new Date().toISOString() };
            showToast('Task updated successfully!');
        }
    } else {
        // Create new task
        tasks.push({
            id: generateId(),
            title,
            description,
            priority,
            category,
            dueDate,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
        showToast('Task created successfully!');
    }

    saveTasks();
    closeModal();
    renderTasks();
}

function showToast(message, type = 'success') {
    // Create toast element if it doesn't exist
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fa-solid ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function toggleTaskStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        task.updatedAt = new Date().toISOString();
        
        if (task.completed) {
            triggerConfetti();
        }
        
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
}

function getProcessedTasks() {
    let filtered = [...tasks];

    // Apply Filter (Status)
    if (currentFilter === 'Active') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentFilter === 'Completed') {
        filtered = filtered.filter(t => t.completed);
    }

    // Apply Category
    if (currentCategory !== 'All') {
        filtered = filtered.filter(t => t.category === currentCategory);
    }

    // Apply Search
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        filtered = filtered.filter(t => 
            t.title.toLowerCase().includes(searchTerm) || 
            (t.description && t.description.toLowerCase().includes(searchTerm))
        );
    }

    // Apply Sort
    if (currentSort === 'dueDate') {
        filtered.sort((a, b) => {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        });
    } else if (currentSort === 'priority') {
        const priorityScore = { high: 3, medium: 2, low: 1 };
        filtered.sort((a, b) => priorityScore[b.priority] - priorityScore[a.priority]);
    } else {
        // Default sort: Uncompleted first, then by creation date (newest first)
        filtered.sort((a, b) => {
            if (a.completed === b.completed) {
                return new Date(b.createdAt) - new Date(a.createdAt);
            }
            return a.completed ? 1 : -1;
        });
    }

    return filtered;
}

function renderTasks() {
    const processedTasks = getProcessedTasks();
    
    taskList.innerHTML = '';
    
    if (processedTasks.length === 0) {
        taskList.appendChild(emptyState);
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';

    processedTasks.forEach(task => {
        const isOverdue = task.dueDate && !task.completed && new Date(task.dueDate) < new Date(new Date().setHours(0,0,0,0));
        
        const taskEl = document.createElement('div');
        taskEl.className = `task-card ${task.completed ? 'completed' : ''} priority-${task.priority}`;
        taskEl.draggable = true; // For potential Drag & Drop extension
        
        taskEl.innerHTML = `
            <div class="priority-pill"></div>
            <div class="task-checkbox-container">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskStatus('${task.id}')">
            </div>
            <div class="task-content">
                <h3 class="task-title">${escapeHTML(task.title)}</h3>
                ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
                <div class="task-meta">
                    <span class="task-badge task-category"><i class="fa-solid fa-tag"></i> ${task.category}</span>
                    ${task.dueDate ? `
                        <span class="task-due ${isOverdue ? 'overdue' : ''}">
                            <i class="fa-regular fa-calendar"></i> ${formatDate(task.dueDate)}
                            ${isOverdue ? '(Overdue)' : ''}
                        </span>
                    ` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn" onclick="editTask('${task.id}')" title="Edit">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="action-btn delete" onclick="deleteTask('${task.id}')" title="Delete">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;
        
        taskList.appendChild(taskEl);
    });
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        openModal(task);
    }
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;

    countAll.textContent = total;
    countActive.textContent = active;
    countCompleted.textContent = completed;

    statTotal.textContent = total;
    statCompleted.textContent = completed;
    statPending.textContent = active;
}

// Helpers
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function formatDate(dateString) {
    if (!dateString) return '';
    const options = { month: 'short', day: 'numeric', timeZone: 'UTC' }; // Force UTC to avoid timezone shift on local dates
    const date = new Date(dateString + 'T00:00:00Z');
    return date.toLocaleDateString(undefined, options);
}

// Confetti Effect
function triggerConfetti() {
    if (typeof confetti === 'function') {
        const duration = 2000;
        const end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 3,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#6366f1', '#ec4899', '#22c55e']
            });
            confetti({
                particleCount: 3,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#6366f1', '#ec4899', '#22c55e']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
}

// Expose necessary functions to window for inline onclick handlers
window.toggleTaskStatus = toggleTaskStatus;
window.deleteTask = deleteTask;
window.editTask = editTask;
