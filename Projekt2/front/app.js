// Aplikacja ToDo - Główna logika aplikacji

// Model danych dla zadania (używany tylko lokalnie, ID generuje backend)
class Task {
    constructor(title, description = '', assignee = '', client = '', priority = 'medium', deadline = '', category = '') {
        // ID jest generowane przez backend, więc nie ustawiamy go tutaj
        this.title = title;
        this.description = description;
        this.assignee = assignee;
        this.client = client;
        this.priority = priority;
        this.deadline = deadline;
        this.category = category;
        this.completed = false;
        this.createdAt = new Date().toISOString();
        this.updatedAt = new Date().toISOString();
    }
}

// Główny obiekt aplikacji
const TodoApp = {
    tasks: [],
    currentFilter: 'all',
    searchQuery: '',
    editingTaskId: null,
    // URL backend API - można zmienić przez window.APP_CONFIG.API_URL
    apiUrl: (window.APP_CONFIG && window.APP_CONFIG.API_URL) || 'http://localhost:3000',
    isLoading: false,

    // Inicjalizacja aplikacji
    async init() {
        this.loadDarkMode();
        this.setupEventListeners();
        this.initMaterialize();
        
        // Sprawdź połączenie z API przed załadowaniem danych
        const isConnected = await this.checkApiConnection();
        if (isConnected) {
            await this.loadTasks();
            this.renderTasks();
            this.updateTaskCounter();
        } else {
            // Pokaż komunikat o braku połączenia
            const container = document.getElementById('tasks-container');
            if (container) {
                container.innerHTML = `
                    <div class="card">
                        <div class="card-content center-align">
                            <p class="red-text"><strong>Brak połączenia z serwerem</strong></p>
                            <p class="grey-text">Upewnij się, że backend działa na http://localhost:3000</p>
                            <button class="btn waves-effect waves-light blue darken-2" onclick="location.reload()">
                                Odśwież stronę
                            </button>
                        </div>
                    </div>
                `;
            }
        }
    },

    // Inicjalizacja komponentów Materialize
    initMaterialize() {
        try {
            // Sprawdzenie dostępności Materialize
            if (typeof M === 'undefined') {
                console.warn('Materialize CSS nie został załadowany');
                return;
            }

            // Date picker
            const datePickerOptions = {
                format: 'yyyy-mm-dd',
                autoClose: true,
                i18n: {
                    months: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
                    monthsShort: ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'],
                    weekdays: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
                    weekdaysShort: ['Nie', 'Pon', 'Wto', 'Śro', 'Czw', 'Pią', 'Sob'],
                    today: 'Dzisiaj',
                    clear: 'Wyczyść',
                    cancel: 'Anuluj',
                    done: 'OK'
                }
            };
            
            const datePickers = document.querySelectorAll('.datepicker');
            if (datePickers.length > 0 && M.Datepicker) {
                M.Datepicker.init(datePickers, datePickerOptions);
            }
            
            // Select dropdown
            const selects = document.querySelectorAll('select');
            if (selects.length > 0 && M.FormSelect) {
                M.FormSelect.init(selects);
            }
            
            // Modal
            const modals = document.querySelectorAll('.modal');
            if (modals.length > 0 && M.Modal) {
                M.Modal.init(modals);
            }
        } catch (error) {
            console.error('Błąd inicjalizacji Materialize:', error);
        }
    },

    // Debounce function dla wyszukiwarki
    debounceTimer: null,
    debounce(func, wait) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(func, wait);
    },

    // Obsługa zdarzeń
    setupEventListeners() {
        // Formularz dodawania zadania
        const taskForm = document.getElementById('task-form');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleAddTask();
            });
        }

        // Przycisk anulowania edycji
        const cancelEditBtn = document.getElementById('cancel-edit');
        if (cancelEditBtn) {
            cancelEditBtn.addEventListener('click', () => {
                this.cancelEdit();
            });
        }

        // Filtry - event delegation
        const filterContainer = document.querySelector('.filter-buttons');
        if (filterContainer) {
            filterContainer.addEventListener('click', (e) => {
                const btn = e.target.closest('.filter-btn');
                if (btn) {
                    const filter = btn.getAttribute('data-filter');
                    if (filter) {
                        this.setFilter(filter);
                    }
                }
            });
        }

        // Wyszukiwarka z debounce
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.debounce(() => {
                    this.searchQuery = e.target.value.toLowerCase();
                    this.renderTasks();
                }, 300);
            });
        }

        // Zapisywanie edycji w modalu
        const saveEditBtn = document.getElementById('save-edit');
        if (saveEditBtn) {
            saveEditBtn.addEventListener('click', () => {
                this.handleSaveEdit();
            });
        }

        // Dark mode toggle
        const darkModeToggle = document.getElementById('dark-mode-toggle');
        if (darkModeToggle) {
            darkModeToggle.addEventListener('change', (e) => {
                this.toggleDarkMode(e.target.checked);
            });
        }

        // Event delegation dla zadań (checkbox, edycja, usuwanie)
        const tasksContainer = document.getElementById('tasks-container');
        if (tasksContainer) {
            tasksContainer.addEventListener('change', (e) => {
                if (e.target.type === 'checkbox' && e.target.id.startsWith('task-')) {
                    const taskId = e.target.id.replace('task-', '');
                    this.toggleTaskStatus(taskId);
                }
            });

            tasksContainer.addEventListener('click', (e) => {
                const target = e.target.closest('button');
                if (!target) return;

                if (target.id.startsWith('edit-')) {
                    const taskId = target.id.replace('edit-', '');
                    this.startEdit(taskId);
                } else if (target.id.startsWith('delete-')) {
                    const taskId = target.id.replace('delete-', '');
                    this.deleteTask(taskId);
                }
            });
        }
    },

    // Walidacja danych wejściowych
    validateAssignee(assignee) {
        if (!assignee) return { valid: true }; // Opcjonalne pole
        
        // Sprawdź czy zawiera cyfry
        if (/\d/.test(assignee)) {
            return { valid: false, message: 'Pole "Wykonawca" nie może zawierać cyfr' };
        }
        
        // Sprawdź limit znaków (10)
        if (assignee.length > 10) {
            return { valid: false, message: 'Pole "Wykonawca" może zawierać maksymalnie 10 znaków' };
        }
        
        return { valid: true };
    },

    validateDeadline(deadline) {
        if (!deadline) return { valid: true }; // Deadline jest opcjonalny
        
        // Sprawdź czy zawiera litery (nie powinno)
        if (/[a-zA-Z]/.test(deadline)) {
            return { valid: false, message: 'Pole "Deadline" nie może zawierać liter. Użyj formatu YYYY-MM-DD' };
        }
        
        // Sprawdź format daty (YYYY-MM-DD)
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;
        if (!datePattern.test(deadline)) {
            return { valid: false, message: 'Pole "Deadline" musi być w formacie YYYY-MM-DD (np. 2025-12-31)' };
        }
        
        // Sprawdź czy data jest w przyszłości
        const deadlineDate = new Date(deadline);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        deadlineDate.setHours(0, 0, 0, 0);
        
        if (deadlineDate < today) {
            return { valid: false, message: 'Data deadline nie może być w przeszłości' };
        }
        
        return { valid: true };
    },

    validateCategory(category) {
        if (!category) return { valid: true }; // Opcjonalne pole
        
        // Sprawdź limit znaków (10)
        if (category.length > 10) {
            return { valid: false, message: 'Pole "Kategoria" może zawierać maksymalnie 10 znaków' };
        }
        
        return { valid: true };
    },

    validateCompleted(completed) {
        // Sprawdź czy to boolean
        if (completed !== undefined && typeof completed !== 'boolean') {
            return { valid: false, message: 'Pole "completed" musi być wartością TRUE lub FALSE' };
        }
        
        return { valid: true };
    },

    // Walidacja URL
    validateUrl(url) {
        try {
            const urlObj = new URL(url);
            // Sprawdź czy URL ma poprawny format (http:// lub https://)
            return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
        } catch (error) {
            return false;
        }
    },

    // API Helper Functions
    async apiRequest(endpoint, method = 'GET', body = null, retries = 3) {
        // Walidacja URL przed wykonaniem requestu
        const fullUrl = `${this.apiUrl}${endpoint}`;
        if (!this.validateUrl(fullUrl)) {
            throw new Error(`Nieprawidłowy adres URL: ${fullUrl}. URL musi zaczynać się od http:// lub https://`);
        }

        const timeout = 10000; // 10 sekund timeout
        
        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), timeout);

                const options = {
                    method,
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    signal: controller.signal
                };

                if (body) {
                    options.body = JSON.stringify(body);
                }

                const response = await fetch(fullUrl, options);
                clearTimeout(timeoutId);
                
                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
                }

                return await response.json();
            } catch (error) {
                if (error.name === 'AbortError') {
                    throw new Error('Request timeout - serwer nie odpowiada');
                }
                
                // Jeśli to ostatnia próba lub błąd 4xx (client error), nie retry
                if (attempt === retries || (error.message && error.message.includes('4'))) {
                    console.error('API Error:', error);
                    throw error;
                }
                
                // Czekaj przed ponowną próbą (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    },

    // Sprawdzenie połączenia z API
    async checkApiConnection() {
        // Najpierw sprawdź czy URL jest poprawny
        if (!this.validateUrl(this.apiUrl)) {
            this.showToast(`Nieprawidłowy adres URL API: ${this.apiUrl}. URL musi zaczynać się od http:// lub https://`, 'error');
            return false;
        }

        try {
            await this.apiRequest('/health', 'GET', null, 1);
            return true;
        } catch (error) {
            console.error('Brak połączenia z API:', error);
            // Sprawdź czy błąd dotyczy URL
            if (error.message && error.message.includes('Nieprawidłowy adres URL')) {
                this.showToast(error.message, 'error');
            } else {
                this.showToast('Brak połączenia z serwerem. Upewnij się, że backend działa na http://localhost:3000', 'error');
            }
            return false;
        }
    },

    // Dodawanie nowego zadania
    async handleAddTask() {
        const title = document.getElementById('task-title').value.trim();
        if (!title) {
            this.showToast('Tytuł zadania jest wymagany!', 'error');
            return;
        }

        const description = document.getElementById('task-description').value.trim();
        const assignee = document.getElementById('task-assignee').value.trim();
        const client = document.getElementById('task-client').value.trim();
        const priority = document.getElementById('task-priority').value;
        const deadline = document.getElementById('task-deadline').value;
        const category = document.getElementById('task-category').value.trim();

        // Walidacja assignee
        const assigneeValidation = this.validateAssignee(assignee);
        if (!assigneeValidation.valid) {
            this.showToast(assigneeValidation.message, 'error');
            return;
        }

        // Walidacja deadline
        const deadlineValidation = this.validateDeadline(deadline);
        if (!deadlineValidation.valid) {
            this.showToast(deadlineValidation.message, 'error');
            return;
        }

        // Walidacja category
        const categoryValidation = this.validateCategory(category);
        if (!categoryValidation.valid) {
            this.showToast(categoryValidation.message, 'error');
            return;
        }

        try {
            this.setLoading(true);
            const newTask = await this.apiRequest('/tasks', 'POST', {
                title,
                description,
                assignee,
                client,
                priority,
                deadline,
                category
            });

            // Odśwież listę zadań z serwera
            await this.loadTasks();
            this.renderTasks();
            this.updateTaskCounter();
            this.resetForm();
            this.showToast('Zadanie zostało dodane!', 'success');
        } catch (error) {
            this.showToast('Błąd dodawania zadania: ' + error.message, 'error');
        } finally {
            this.setLoading(false);
        }
    },

    // Ustawienie stanu ładowania
    setLoading(loading) {
        this.isLoading = loading;
        const submitBtn = document.querySelector('#task-form button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = loading;
            submitBtn.textContent = loading ? 'Dodawanie...' : 'Dodaj zadanie';
        }
    },

    // Reset formularza
    resetForm() {
        const taskForm = document.getElementById('task-form');
        if (taskForm) {
            taskForm.reset();
        }
        const cancelEditBtn = document.getElementById('cancel-edit');
        if (cancelEditBtn) {
            cancelEditBtn.style.display = 'none';
        }
        this.editingTaskId = null;
        
        // Reinicjalizacja Materialize
        if (typeof M !== 'undefined' && M.FormSelect) {
            try {
                M.FormSelect.init(document.querySelectorAll('select'));
                if (M.updateTextFields) {
                    M.updateTextFields();
                }
            } catch (error) {
                console.error('Błąd reinicjalizacji formularza:', error);
            }
        }
    },

    // Usuwanie zadania
    deleteTask(taskId) {
        // Tworzenie modala potwierdzenia
        const confirmModal = document.getElementById('confirm-delete-modal');
        if (confirmModal) {
            const modal = M.Modal.getInstance(confirmModal) || M.Modal.init(confirmModal);
            const confirmBtn = document.getElementById('confirm-delete-btn');
            
            // Usunięcie poprzedniego listenera jeśli istnieje
            const newConfirmBtn = confirmBtn.cloneNode(true);
            confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
            
            newConfirmBtn.addEventListener('click', async () => {
                try {
                    this.setLoading(true);
                    await this.apiRequest(`/tasks/${taskId}`, 'DELETE');
                    await this.loadTasks();
                    this.renderTasks();
                    this.updateTaskCounter();
                    this.showToast('Zadanie zostało usunięte!', 'success');
                    modal.close();
                } catch (error) {
                    this.showToast('Błąd usuwania zadania: ' + error.message, 'error');
                } finally {
                    this.setLoading(false);
                }
            });
            
            modal.open();
        } else {
            // Fallback do confirm jeśli modal nie istnieje
            if (confirm('Czy na pewno chcesz usunąć to zadanie?')) {
                this.deleteTaskAsync(taskId);
            }
        }
    },

    // Asynchroniczne usuwanie zadania (helper)
    async deleteTaskAsync(taskId) {
        try {
            this.setLoading(true);
            await this.apiRequest(`/tasks/${taskId}`, 'DELETE');
            await this.loadTasks();
            this.renderTasks();
            this.updateTaskCounter();
            this.showToast('Zadanie zostało usunięte!', 'success');
        } catch (error) {
            this.showToast('Błąd usuwania zadania: ' + error.message, 'error');
        } finally {
            this.setLoading(false);
        }
    },

    // Przełączanie statusu zadania (zakończone/aktywne) z debounce
    toggleTaskStatusDebounceTimer: null,
    async toggleTaskStatus(taskId) {
        // Debounce - anuluj poprzedni request jeśli istnieje
        if (this.toggleTaskStatusDebounceTimer) {
            clearTimeout(this.toggleTaskStatusDebounceTimer);
        }

        // Konwersja taskId na string dla porównania
        const taskIdStr = String(taskId);
        const task = this.tasks.find(t => String(t.id) === taskIdStr);
        if (!task) return;

        // Optimistic update - zmień UI natychmiast
        const newCompletedStatus = !task.completed;
        const previousStatus = task.completed;
        task.completed = newCompletedStatus;
        this.renderTasks();
        
        // Debounce requestu (300ms)
        this.toggleTaskStatusDebounceTimer = setTimeout(async () => {
            try {
                await this.apiRequest(`/tasks/${taskId}`, 'PUT', {
                    completed: newCompletedStatus
                });
                
                // Odśwież listę zadań z serwera
                await this.loadTasks();
                this.renderTasks();
                this.updateTaskCounter();
                const status = newCompletedStatus ? 'zakończone' : 'przywrócone';
                this.showToast(`Zadanie zostało ${status}!`, 'success');
            } catch (error) {
                // Rollback przy błędzie
                task.completed = previousStatus;
                this.renderTasks();
                this.showToast('Błąd aktualizacji zadania: ' + error.message, 'error');
            }
        }, 300);
    },

    // Wypełnienie formularza danymi zadania (wyodrębniona funkcja)
    fillFormWithTaskData(task, formPrefix = 'task') {
        const fields = ['title', 'description', 'assignee', 'client', 'priority', 'deadline', 'category'];
        fields.forEach(field => {
            const el = document.getElementById(`${formPrefix}-${field}`);
            if (el) {
                if (field === 'priority') {
                    el.value = task[field] || 'medium';
                } else {
                    el.value = task[field] || '';
                }
            }
        });

        // Aktualizacja Materialize
        if (typeof M !== 'undefined' && M.FormSelect) {
            try {
                M.FormSelect.init(document.querySelectorAll('select'));
                if (M.updateTextFields) {
                    M.updateTextFields();
                }
            } catch (error) {
                console.error('Błąd aktualizacji formularza:', error);
            }
        }
    },

    // Rozpoczęcie edycji zadania
    startEdit(taskId) {
        // Konwersja taskId na string dla porównania
        const taskIdStr = String(taskId);
        const task = this.tasks.find(t => String(t.id) === taskIdStr);
        if (!task) return;

        this.editingTaskId = taskId;
        
        // Wypełnienie głównego formularza
        this.fillFormWithTaskData(task, 'task');

        // Wypełnienie modala edycji (jeśli istnieje)
        this.fillFormWithTaskData(task, 'edit');

        // Pokazanie przycisku anulowania
        const cancelBtn = document.getElementById('cancel-edit');
        if (cancelBtn) {
            cancelBtn.style.display = 'inline-block';
        }
        
        // Otwarcie modala edycji jeśli istnieje
        const modalEl = document.getElementById('edit-modal');
        if (modalEl && typeof M !== 'undefined' && M.Modal) {
            try {
                const modal = M.Modal.getInstance(modalEl);
                if (modal) {
                    modal.open();
                } else {
                    const newModal = M.Modal.init(modalEl);
                    newModal.open();
                }
            } catch (error) {
                console.error('Błąd otwierania modala:', error);
            }
        } else {
            // Przewinięcie do formularza jeśli nie ma modala
            const taskForm = document.getElementById('task-form');
            if (taskForm) {
                taskForm.scrollIntoView({ behavior: 'smooth' });
            }
        }
    },

    // Zapisywanie edycji zadania
    async handleSaveEdit() {
        if (!this.editingTaskId) return;

        // Konwersja editingTaskId na string dla porównania
        const taskIdStr = String(this.editingTaskId);
        const task = this.tasks.find(t => String(t.id) === taskIdStr);
        if (!task) return;

        // Użycie pól z modala edycji lub głównego formularza
        const titleEl = document.getElementById('edit-title') || document.getElementById('task-title');
        const title = titleEl ? titleEl.value.trim() : '';
        
        if (!title) {
            this.showToast('Tytuł zadania jest wymagany!', 'error');
            return;
        }

        // Aktualizacja zadania - sprawdzenie czy są pola z modala
        const descEl = document.getElementById('edit-description') || document.getElementById('task-description');
        const assigneeEl = document.getElementById('edit-assignee') || document.getElementById('task-assignee');
        const clientEl = document.getElementById('edit-client') || document.getElementById('task-client');
        const priorityEl = document.getElementById('edit-priority') || document.getElementById('task-priority');
        const deadlineEl = document.getElementById('edit-deadline') || document.getElementById('task-deadline');
        const categoryEl = document.getElementById('edit-category') || document.getElementById('task-category');

        const deadline = deadlineEl ? deadlineEl.value : '';
        const assignee = assigneeEl ? assigneeEl.value.trim() : '';
        const category = categoryEl ? categoryEl.value.trim() : '';

        // Walidacja assignee
        const assigneeValidation = this.validateAssignee(assignee);
        if (!assigneeValidation.valid) {
            this.showToast(assigneeValidation.message, 'error');
            return;
        }

        // Walidacja deadline
        const deadlineValidation = this.validateDeadline(deadline);
        if (!deadlineValidation.valid) {
            this.showToast(deadlineValidation.message, 'error');
            return;
        }

        // Walidacja category
        const categoryValidation = this.validateCategory(category);
        if (!categoryValidation.valid) {
            this.showToast(categoryValidation.message, 'error');
            return;
        }

        try {
            this.setLoading(true);
            await this.apiRequest(`/tasks/${this.editingTaskId}`, 'PUT', {
                title,
                description: descEl ? descEl.value.trim() : '',
                assignee,
                client: clientEl ? clientEl.value.trim() : '',
                priority: priorityEl ? priorityEl.value : 'medium',
                deadline,
                category
            });

            // Odśwież listę zadań z serwera
            await this.loadTasks();
            this.renderTasks();
            this.resetForm();
            
            // Zamknięcie modala jeśli istnieje
            const modalEl = document.getElementById('edit-modal');
            if (modalEl && typeof M !== 'undefined' && M.Modal) {
                try {
                    const modal = M.Modal.getInstance(modalEl);
                    if (modal) {
                        modal.close();
                    }
                } catch (error) {
                    console.error('Błąd zamykania modala:', error);
                }
            }
            
            this.showToast('Zadanie zostało zaktualizowane!', 'success');
        } catch (error) {
            this.showToast('Błąd aktualizacji zadania: ' + error.message, 'error');
        } finally {
            this.setLoading(false);
        }
    },

    // Anulowanie edycji
    cancelEdit() {
        this.resetForm();
        this.showToast('Edycja anulowana', 'info');
    },

    // Ustawienie filtra
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Aktualizacja przycisków filtrów
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-filter') === filter) {
                btn.classList.add('active');
            }
        });

        this.renderTasks();
    },

    // Cache dla posortowanych zadań
    sortedTasksCache: null,
    lastSortKey: null,

    // Filtrowanie zadań
    getFilteredTasks() {
        let filtered = this.tasks;

        // Filtrowanie po statusie
        if (this.currentFilter === 'active') {
            filtered = filtered.filter(task => !task.completed);
        } else if (this.currentFilter === 'completed') {
            filtered = filtered.filter(task => task.completed);
        }

        // Wyszukiwanie z obsługą null/undefined
        if (this.searchQuery) {
            filtered = filtered.filter(task => {
                const searchLower = this.searchQuery.toLowerCase();
                const safeString = (str) => (str || '').toLowerCase();
                return safeString(task.title).includes(searchLower) ||
                       safeString(task.description).includes(searchLower) ||
                       safeString(task.assignee).includes(searchLower) ||
                       safeString(task.client).includes(searchLower) ||
                       safeString(task.category).includes(searchLower);
            });
        }

        // Tworzenie klucza cache
        const sortKey = `${this.currentFilter}-${this.searchQuery}-${this.tasks.length}`;
        
        // Sprawdzenie czy można użyć cache
        if (this.sortedTasksCache && this.lastSortKey === sortKey) {
            return this.sortedTasksCache;
        }

        // Sortowanie: najpierw aktywne, potem zakończone, potem po priorytecie i dacie
        filtered.sort((a, b) => {
            // Najpierw aktywne przed zakończonymi
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            
            // Priorytet (high > medium > low)
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            
            // Data utworzenia (nowsze pierwsze)
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        // Zapisanie do cache
        this.sortedTasksCache = filtered;
        this.lastSortKey = sortKey;

        return filtered;
    },

    // Renderowanie zadań
    renderTasks() {
        const container = document.getElementById('tasks-container');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            const message = this.searchQuery 
                ? 'Brak zadań pasujących do wyszukiwania.' 
                : this.currentFilter === 'active' 
                    ? 'Brak aktywnych zadań.' 
                    : this.currentFilter === 'completed' 
                        ? 'Brak zakończonych zadań.' 
                        : 'Brak zadań. Dodaj pierwsze zadanie!';
            
            container.innerHTML = `
                <div class="card">
                    <div class="card-content center-align">
                        <p class="grey-text">${message}</p>
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredTasks.map(task => this.renderTask(task)).join('');
        
        // Event delegation jest już skonfigurowane w setupEventListeners
        // Nie trzeba dodawać listenerów dla każdego zadania osobno
    },

    // Renderowanie pojedynczego zadania
    renderTask(task) {
        const isOverdue = task.deadline && !task.completed && new Date(task.deadline) < new Date();
        const priorityClass = `priority-${task.priority}`;
        const priorityLabels = { low: 'Niski', medium: 'Średni', high: 'Wysoki' };
        const priorityColors = { low: 'green', medium: 'orange', high: 'red' };

        const deadlineDisplay = task.deadline 
            ? new Date(task.deadline).toLocaleDateString('pl-PL')
            : 'Brak';

        const createdAtDisplay = new Date(task.createdAt).toLocaleDateString('pl-PL');

        return `
            <div class="card task-card ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''} ${priorityClass}" data-task-id="${task.id}">
                <div class="card-content">
                    <div class="row valign-wrapper">
                        <div class="col s1">
                            <label>
                                <input type="checkbox" id="task-${task.id}" ${task.completed ? 'checked' : ''} />
                                <span></span>
                            </label>
                        </div>
                        <div class="col s11">
                            <div class="row">
                                <div class="col s12 m8">
                                    <h5 class="${task.completed ? 'strikethrough' : ''}">${this.escapeHtml(task.title)}</h5>
                                    ${task.description ? `<p class="${task.completed ? 'strikethrough grey-text' : ''}">${this.escapeHtml(task.description)}</p>` : ''}
                                </div>
                                <div class="col s12 m4 right-align">
                                    <span class="badge ${priorityColors[task.priority]} white-text">${priorityLabels[task.priority]}</span>
                                    ${isOverdue && !task.completed ? '<span class="badge red white-text">Przeterminowane</span>' : ''}
                                </div>
                            </div>
                            <div class="row task-meta">
                                <div class="col s12 m6">
                                    <p class="task-info">
                                        <i class="material-icons tiny">person</i>
                                        <strong>Wykonawca:</strong> ${this.escapeHtml(task.assignee || 'Nie przypisano')}
                                    </p>
                                    <p class="task-info">
                                        <i class="material-icons tiny">person_outline</i>
                                        <strong>Zleceniodawca:</strong> ${this.escapeHtml(task.client || 'Nie przypisano')}
                                    </p>
                                    <p class="task-info">
                                        <i class="material-icons tiny">event</i>
                                        <strong>Deadline:</strong> ${this.escapeHtml(deadlineDisplay)}
                                    </p>
                                </div>
                                <div class="col s12 m6">
                                    <p class="task-info">
                                        <i class="material-icons tiny">label</i>
                                        <strong>Kategoria:</strong> ${this.escapeHtml(task.category || 'Brak')}
                                    </p>
                                    <p class="task-info">
                                        <i class="material-icons tiny">schedule</i>
                                        <strong>Utworzono:</strong> ${this.escapeHtml(createdAtDisplay)}
                                    </p>
                                </div>
                            </div>
                            <div class="row">
                                <div class="col s12 right-align">
                                    <button class="btn-small waves-effect waves-light blue darken-2" id="edit-${task.id}">
                                        <i class="material-icons left">edit</i>Edytuj
                                    </button>
                                    <button class="btn-small waves-effect waves-light red" id="delete-${task.id}">
                                        <i class="material-icons left">delete</i>Usuń
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // Escape HTML (zabezpieczenie przed XSS)
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // Aktualizacja licznika zadań
    updateTaskCounter() {
        const activeCount = this.tasks.filter(task => !task.completed).length;
        const activeCountEl = document.getElementById('active-count');
        const activeCountMobileEl = document.getElementById('active-count-mobile');
        
        if (activeCountEl) {
            activeCountEl.textContent = activeCount;
        }
        if (activeCountMobileEl) {
            activeCountMobileEl.textContent = activeCount;
        }
    },

    // Walidacja struktury zadania z API
    validateTaskStructure(task) {
        return task &&
               typeof task === 'object' &&
               typeof task.id !== 'undefined' &&
               typeof task.title === 'string' &&
               typeof task.completed === 'boolean';
    },

    // Ładowanie zadań z API
    async loadTasks() {
        try {
            this.sortedTasksCache = null;
            this.lastSortKey = null;
            
            const tasks = await this.apiRequest('/tasks');
            
            // Walidacja i konwersja danych
            if (!Array.isArray(tasks)) {
                throw new Error('Otrzymano nieprawidłowy format danych z serwera');
            }
            
            // Filtrowanie tylko poprawnych zadań i konwersja ID
            this.tasks = tasks
                .filter(task => this.validateTaskStructure(task))
                .map(task => ({
                    ...task,
                    id: String(task.id) // API zwraca liczby, frontend używa stringów
                }));
        } catch (error) {
            console.error('Błąd ładowania zadań:', error);
            if (!error.message.includes('timeout')) {
                this.showToast('Błąd połączenia z serwerem. Sprawdź czy backend działa na http://localhost:3000', 'error');
            }
            this.tasks = [];
        }
    },

    // Wyświetlanie powiadomień (toast)
    showToast(message, type = 'info') {
        const colors = {
            success: 'green',
            error: 'red',
            info: 'blue',
            warning: 'orange'
        };

        const color = colors[type] || 'blue';
        
        // Użycie Materialize toast jeśli dostępne
        if (typeof M !== 'undefined' && M.toast) {
            M.toast({
                html: message,
                classes: color,
                displayLength: 3000
            });
        } else {
            // Fallback - prosty alert
            alert(message);
        }
    },

    // Ładowanie stanu dark mode z localStorage
    loadDarkMode() {
        try {
            const darkMode = localStorage.getItem('darkMode') === 'true';
            const toggle = document.getElementById('dark-mode-toggle');
            if (toggle) {
                toggle.checked = darkMode;
            }
            this.applyDarkMode(darkMode);
        } catch (error) {
            console.error('Błąd ładowania dark mode:', error);
        }
    },

    // Przełączanie dark mode
    toggleDarkMode(enabled) {
        this.applyDarkMode(enabled);
        try {
            localStorage.setItem('darkMode', enabled.toString());
        } catch (error) {
            console.error('Błąd zapisywania dark mode:', error);
        }
    },

    // Zastosowanie dark mode
    applyDarkMode(enabled) {
        const body = document.body;
        if (enabled) {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
    }
};

// Inicjalizacja aplikacji po załadowaniu DOM
document.addEventListener('DOMContentLoaded', () => {
    TodoApp.init();
});

