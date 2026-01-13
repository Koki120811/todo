// グローバル状態
let todos = [];
let currentFilter = 'all';
let currentSort = 'created';

// DOM要素の取得
const todoForm = document.getElementById('todoForm');
const todoList = document.getElementById('todoList');
const emptyState = document.getElementById('emptyState');
const filterBtns = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sortSelect');
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const closeModalBtn = document.getElementById('closeModal');
const cancelEditBtn = document.getElementById('cancelEdit');

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    loadTodos();
    setupEventListeners();
    renderTodos();
});

// イベントリスナーの設定
function setupEventListeners() {
    todoForm.addEventListener('submit', handleAddTodo);
    editForm.addEventListener('submit', handleEditTodo);
    filterBtns.forEach(btn => {
        btn.addEventListener('click', handleFilter);
    });
    sortSelect.addEventListener('change', handleSort);
    closeModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
}

// LocalStorageからタスクを読み込み
function loadTodos() {
    const savedTodos = localStorage.getItem('todos');
    if (savedTodos) {
        try {
            todos = JSON.parse(savedTodos);
        } catch (error) {
            console.error('Failed to load todos:', error);
            todos = [];
        }
    }
}

// LocalStorageにタスクを保存
function saveTodos() {
    try {
        localStorage.setItem('todos', JSON.stringify(todos));
    } catch (error) {
        console.error('Failed to save todos:', error);
        alert('タスクの保存に失敗しました。ブラウザのストレージ容量を確認してください。');
    }
}

// ユニークIDを生成
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// HTMLエスケープ（XSS対策）
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// タスクを追加
function handleAddTodo(e) {
    e.preventDefault();

    const title = document.getElementById('todoTitle').value.trim();
    const description = document.getElementById('todoDescription').value.trim();
    const priority = document.getElementById('todoPriority').value;
    const dueDate = document.getElementById('todoDueDate').value;

    if (!title) {
        alert('タイトルを入力してください');
        return;
    }

    const newTodo = {
        id: generateId(),
        title,
        description,
        priority,
        dueDate: dueDate || null,
        completed: false,
        createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    saveTodos();
    renderTodos();
    todoForm.reset();
}

// タスクを削除
function deleteTodo(id) {
    if (confirm('このタスクを削除してもよろしいですか？')) {
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        renderTodos();
    }
}

// 完了状態を切り替え
function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos();
        renderTodos();
    }
}

// 編集モーダルを開く
function openEditModal(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    document.getElementById('editTodoId').value = todo.id;
    document.getElementById('editTodoTitle').value = todo.title;
    document.getElementById('editTodoDescription').value = todo.description || '';
    document.getElementById('editTodoPriority').value = todo.priority;
    document.getElementById('editTodoDueDate').value = todo.dueDate || '';

    editModal.classList.add('active');
}

// 編集モーダルを閉じる
function closeEditModal() {
    editModal.classList.remove('active');
    editForm.reset();
}

// タスクを編集
function handleEditTodo(e) {
    e.preventDefault();

    const id = document.getElementById('editTodoId').value;
    const title = document.getElementById('editTodoTitle').value.trim();
    const description = document.getElementById('editTodoDescription').value.trim();
    const priority = document.getElementById('editTodoPriority').value;
    const dueDate = document.getElementById('editTodoDueDate').value;

    if (!title) {
        alert('タイトルを入力してください');
        return;
    }

    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.title = title;
        todo.description = description;
        todo.priority = priority;
        todo.dueDate = dueDate || null;

        saveTodos();
        renderTodos();
        closeEditModal();
    }
}

// フィルタリング
function handleFilter(e) {
    currentFilter = e.target.dataset.filter;

    filterBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    renderTodos();
}

// ソート
function handleSort(e) {
    currentSort = e.target.value;
    renderTodos();
}

// タスクをフィルタリング
function filterTodos(todos) {
    switch (currentFilter) {
        case 'active':
            return todos.filter(todo => !todo.completed);
        case 'completed':
            return todos.filter(todo => todo.completed);
        default:
            return todos;
    }
}

// タスクをソート
function sortTodos(todos) {
    const sorted = [...todos];

    switch (currentSort) {
        case 'priority':
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            sorted.sort((a, b) => {
                const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
                if (priorityDiff !== 0) return priorityDiff;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });
            break;
        case 'dueDate':
            sorted.sort((a, b) => {
                if (!a.dueDate && !b.dueDate) return new Date(b.createdAt) - new Date(a.createdAt);
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                const dateDiff = new Date(a.dueDate) - new Date(b.dueDate);
                if (dateDiff !== 0) return dateDiff;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });
            break;
        case 'created':
        default:
            sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
    }

    return sorted;
}

// 期限の状態を判定
function getDueDateStatus(dueDate) {
    if (!dueDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return 'overdue';
    } else if (diffDays === 0) {
        return 'today';
    } else if (diffDays <= 1) {
        return 'warning';
    }

    return 'normal';
}

// 日付を表示形式に変換
function formatDate(dateString) {
    if (!dateString) return '';

    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}/${month}/${day}`;
}

// タスクカードのHTMLを生成
function createTodoCard(todo) {
    const dueDateStatus = getDueDateStatus(todo.dueDate);
    const dueDateClass = dueDateStatus === 'overdue' ? 'overdue' :
                        (dueDateStatus === 'today' || dueDateStatus === 'warning') ? 'warning' : '';

    const dueDateText = todo.dueDate ? formatDate(todo.dueDate) : '期限なし';

    return `
        <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
            <input type="checkbox" class="todo-checkbox"
                   ${todo.completed ? 'checked' : ''}
                   onchange="toggleTodo('${todo.id}')">
            <div class="todo-content">
                <div class="todo-header">
                    <h3 class="todo-title">${escapeHtml(todo.title)}</h3>
                    <span class="priority-badge priority-${todo.priority}">
                        ${todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低'}
                    </span>
                </div>
                ${todo.description ? `<p class="todo-description">${escapeHtml(todo.description)}</p>` : ''}
                <div class="todo-meta">
                    <span class="due-date ${dueDateClass}">${dueDateText}</span>
                </div>
            </div>
            <div class="todo-actions">
                <button class="btn-icon btn-edit" onclick="openEditModal('${todo.id}')">編集</button>
                <button class="btn-icon btn-delete" onclick="deleteTodo('${todo.id}')">削除</button>
            </div>
        </div>
    `;
}

// タスクをレンダリング
function renderTodos() {
    let filteredTodos = filterTodos(todos);
    filteredTodos = sortTodos(filteredTodos);

    if (filteredTodos.length === 0) {
        todoList.innerHTML = '';
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        todoList.innerHTML = filteredTodos.map(todo => createTodoCard(todo)).join('');
    }
}
