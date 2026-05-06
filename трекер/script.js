// ------------------- УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ (localStorage) -------------------
let currentUser = null;

function getUsers() {
    const users = localStorage.getItem('habitUsers');
    return users ? JSON.parse(users) : {};
}

function saveUsers(users) {
    localStorage.setItem('habitUsers', JSON.stringify(users));
}

// Регистрация
function register(username, password) {
    const users = getUsers();
    if (users[username]) {
        return { success: false, message: 'Пользователь уже существует' };
    }
    if (!username.trim() || password.length < 3) {
        return { success: false, message: 'Логин не должен быть пустым, пароль от 3 символов' };
    }
    users[username] = { password: password, habits: [] };
    saveUsers(users);
    return { success: true, message: 'Регистрация успешна! Теперь войдите.' };
}

// Вход
function login(username, password) {
    const users = getUsers();
    const user = users[username];
    if (!user || user.password !== password) {
        return { success: false, message: 'Неверный логин или пароль' };
    }
    return { success: true, user: { username, habits: user.habits || [] } };
}

// Загрузить привычки текущего пользователя
function loadHabitsForUser(username) {
    const users = getUsers();
    if (users[username]) {
        return users[username].habits || [];
    }
    return [];
}

// Сохранить привычки текущего пользователя
function saveHabitsForUser(username, habits) {
    const users = getUsers();
    if (users[username]) {
        users[username].habits = habits;
        saveUsers(users);
    }
}

// ------------------- СОСТОЯНИЕ ТРЕКЕРА -------------------
let habits = [];

function saveHabitsToStorage() {
    if (currentUser) {
        saveHabitsForUser(currentUser.username, habits);
    }
}

function loadHabitsFromStorage() {
    if (currentUser) {
        habits = loadHabitsForUser(currentUser.username);
    } else {
        habits = [];
    }
    renderList();
}

// Вспомогательные функции рендера и работы с привычками
function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

function updateStats() {
    const total = habits.length;
    const completedCount = habits.filter(h => h.completed).length;
    const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
    
    const statsTextSpan = document.getElementById('statsText');
    const percentTextSpan = document.getElementById('percentText');
    const progressFill = document.getElementById('progressFill');
    if (statsTextSpan) statsTextSpan.innerText = `${completedCount} из ${total} выполнено`;
    if (percentTextSpan) percentTextSpan.innerText = `${percent}%`;
    if (progressFill) progressFill.style.width = `${percent}%`;
}

function renderList() {
    const container = document.getElementById('habitsList');
    if (!container) return;
    
    if (!habits.length) {
        container.innerHTML = '<div class="empty-placeholder">✨ Добавьте первую привычку</div>';
        updateStats();
        return;
    }
    
    let html = '';
    habits.forEach(habit => {
        const textClass = habit.completed ? 'habit-text completed-text' : 'habit-text';
        const checkedAttr = habit.completed ? 'checked' : '';
        html += `
            <div class="habit-card" data-id="${habit.id}">
                <input type="checkbox" class="habit-checkbox" ${checkedAttr} data-id="${habit.id}">
                <span class="${textClass}">${escapeHtml(habit.text)}</span>
                <button class="delete-btn" data-id="${habit.id}">🗑️</button>
            </div>
        `;
    });
    container.innerHTML = html;
    updateStats();
}

function addHabit(text) {
    const trimmed = text.trim();
    if (trimmed === "") return false;
    if (trimmed.length > 60) return false;
    
    const newHabit = {
        id: Date.now() + Math.floor(Math.random() * 10000),
        text: trimmed,
        completed: false
    };
    habits.push(newHabit);
    saveHabitsToStorage();
    renderList();
    return true;
}

function deleteHabitById(id) {
    habits = habits.filter(h => h.id !== id);
    saveHabitsToStorage();
    renderList();
}

function toggleCompleted(id) {
    const habit = habits.find(h => h.id === id);
    if (habit) {
        habit.completed = !habit.completed;
        saveHabitsToStorage();
        renderList();
    }
}

function clearCompleted() {
    const newHabits = habits.filter(h => !h.completed);
    if (newHabits.length === habits.length) return;
    habits = newHabits;
    saveHabitsToStorage();
    renderList();
}

// ------------------- ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ -------------------
function showAuthScreen() {
    document.getElementById('authScreen').classList.remove('hidden');
    document.getElementById('trackerScreen').classList.add('hidden');
    currentUser = null;
    localStorage.removeItem('habitCurrentUser');
}

function showTrackerScreen(user) {
    currentUser = user;
    localStorage.setItem('habitCurrentUser', JSON.stringify({ username: user.username }));
    loadHabitsFromStorage();
    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('trackerScreen').classList.remove('hidden');
}

// Проверка сохранённой сессии при загрузке
function checkSession() {
    const saved = localStorage.getItem('habitCurrentUser');
    if (saved) {
        try {
            const { username } = JSON.parse(saved);
            const users = getUsers();
            if (users[username]) {
                currentUser = { username, habits: users[username].habits || [] };
                showTrackerScreen(currentUser);
                return true;
            }
        } catch(e) {}
    }
    showAuthScreen();
    return false;
}

// ------------------- ОБРАБОТЧИКИ UI -------------------
function initAuthUI() {
    // Переключение вкладок
    const tabBtns = document.querySelectorAll('.tab-btn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const tab = btn.dataset.tab;
            if (tab === 'login') {
                loginForm.classList.add('active');
                registerForm.classList.remove('active');
            } else {
                registerForm.classList.add('active');
                loginForm.classList.remove('active');
            }
            // очищаем ошибки
            document.getElementById('loginError').innerText = '';
            document.getElementById('regError').innerText = '';
        });
    });
    
    // Логин
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        const result = login(username, password);
        if (result.success) {
            showTrackerScreen(result.user);
        } else {
            document.getElementById('loginError').innerText = result.message;
        }
    });
    
    // Регистрация
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value;
        const password = document.getElementById('regPassword').value;
        const result = register(username, password);
        if (result.success) {
            document.getElementById('regError').innerText = result.message;
            // переключим на вкладку входа
            document.querySelector('.tab-btn[data-tab="login"]').click();
            document.getElementById('loginUsername').value = username;
            document.getElementById('loginPassword').value = '';
        } else {
            document.getElementById('regError').innerText = result.message;
        }
    });
}

function initTrackerUI() {
    const habitForm = document.getElementById('habitForm');
    const habitInput = document.getElementById('habitInput');
    const habitsContainer = document.getElementById('habitsList');
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (habitForm) {
        habitForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = habitInput.value;
            if (addHabit(val)) {
                habitInput.value = '';
                habitInput.focus();
            } else {
                habitInput.placeholder = 'Введите цель (3-60 символов)';
                setTimeout(() => {
                    habitInput.placeholder = 'Новая привычка, например: пробежка, вода';
                }, 1500);
            }
        });
    }
    
    if (habitsContainer) {
        habitsContainer.addEventListener('click', (e) => {
            const checkbox = e.target.closest('.habit-checkbox');
            if (checkbox && checkbox.dataset.id) {
                const id = Number(checkbox.dataset.id);
                toggleCompleted(id);
                return;
            }
            const delBtn = e.target.closest('.delete-btn');
            if (delBtn && delBtn.dataset.id) {
                const id = Number(delBtn.dataset.id);
                deleteHabitById(id);
                return;
            }
        });
    }
    
    if (clearCompletedBtn) {
        clearCompletedBtn.addEventListener('click', () => clearCompleted());
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            showAuthScreen();
        });
    }
}

// ------------------- ЗАПУСК -------------------
document.addEventListener('DOMContentLoaded', () => {
    initAuthUI();
    initTrackerUI();
    checkSession();
});