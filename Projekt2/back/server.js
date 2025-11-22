// TODO API - REST API Menadżera Zadań
// Backend serwer z zapisem danych do pliku JSON

const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// Compression middleware - kompresja odpowiedzi
app.use(compression());

// Rate limiting - ochrona przed spamowaniem API
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minut
    max: 100, // maksymalnie 100 requestów na IP w oknie czasowym
    message: {
        error: 'Too many requests',
        message: 'Zbyt wiele żądań z tego adresu IP. Spróbuj ponownie za chwilę.'
    },
    standardHeaders: true, // Zwraca informacje o limicie w nagłówkach
    legacyHeaders: false
});
app.use('/tasks', limiter); // Rate limiting tylko dla endpointów /tasks

// Logging middleware - logowanie requestów (tylko w development)
if (process.env.NODE_ENV !== 'production') {
    app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
        next();
    });
}

// Middleware do parsowania JSON z obsługą błędów
app.use(express.json({
    limit: '10mb',
    strict: true,
    type: 'application/json'
}));

// Middleware do obsługi błędów parsowania JSON
app.use((err, req, res, next) => {
    // Błąd parsowania JSON
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            error: 'Bad request',
            message: 'Nieprawidłowy format JSON. Sprawdź składnię danych. Upewnij się, że używasz Content-Type: application/json'
        });
    }
    
    // Błąd typu (nie JSON)
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'Bad request',
            message: 'Nieprawidłowy format danych. Wymagany format JSON z nagłówkiem Content-Type: application/json'
        });
    }
    
    next(err);
});

// CORS - pozwól frontendowi na dostęp do API
// W produkcji należy ograniczyć do konkretnych domen
app.use((req, res, next) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS 
        ? process.env.ALLOWED_ORIGINS.split(',') 
        : ['http://localhost:8080', 'http://127.0.0.1:8080', 'file://'];
    
    const origin = req.headers.origin;
    
    // W development pozwól na wszystkie (dla łatwego testowania)
    // W produkcji użyj: process.env.NODE_ENV === 'production' ? allowedOrigins.includes(origin) : true
    if (process.env.NODE_ENV === 'production' && origin && !allowedOrigins.includes(origin)) {
        return res.status(403).json({ error: 'Forbidden', message: 'Origin not allowed' });
    }
    
    res.header('Access-Control-Allow-Origin', process.env.NODE_ENV === 'production' && origin ? origin : '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Funkcja pomocnicza do odczytu zadań z pliku
async function readTasks() {
    try {
        const data = await fs.readFile(TASKS_FILE, 'utf8');
        
        // Sprawdź czy plik nie jest pusty
        if (!data || data.trim() === '') {
            await writeTasks([]);
            return [];
        }
        
        try {
            const parsed = JSON.parse(data);
            
            // Sprawdź czy to tablica
            if (!Array.isArray(parsed)) {
                console.error('Plik tasks.json nie zawiera tablicy. Tworzenie nowego pliku.');
                await writeTasks([]);
                return [];
            }
            
            return parsed;
        } catch (parseError) {
            // Błąd parsowania JSON - plik jest uszkodzony
            console.error('Błąd parsowania JSON w tasks.json:', parseError.message);
            // Utwórz backup uszkodzonego pliku
            const backupFile = `${TASKS_FILE}.backup.${Date.now()}`;
            try {
                // Kopiuj plik do backupu
                const backupData = await fs.readFile(TASKS_FILE, 'utf8');
                await fs.writeFile(backupFile, backupData, 'utf8');
                console.log(`Utworzono backup uszkodzonego pliku: ${backupFile}`);
            } catch (backupError) {
                console.error('Nie udało się utworzyć backupu:', backupError);
            }
            // Utwórz nowy pusty plik
            await writeTasks([]);
            return [];
        }
    } catch (error) {
        // Jeśli plik nie istnieje, zwróć pustą tablicę
        if (error.code === 'ENOENT') {
            await writeTasks([]);
            return [];
        }
        throw error;
    }
}

// Funkcja pomocnicza do zapisu zadań do pliku
async function writeTasks(tasks) {
    try {
        await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
    } catch (error) {
        console.error('Błąd zapisu do pliku:', error);
        throw error;
    }
}

// Funkcja pomocnicza do generowania następnego ID
function getNextId(tasks) {
    if (tasks.length === 0) return 1;
    return Math.max(...tasks.map(task => task.id)) + 1;
}

// Funkcje walidacji danych
function validateAssignee(assignee) {
    if (!assignee) return { valid: true }; // Opcjonalne pole
    
    // Sprawdź czy zawiera cyfry
    if (/\d/.test(assignee)) {
        return { valid: false, message: 'Pole "assignee" nie może zawierać cyfr' };
    }
    
    // Sprawdź limit znaków (10)
    if (assignee.length > 10) {
        return { valid: false, message: 'Pole "assignee" może zawierać maksymalnie 10 znaków' };
    }
    
    return { valid: true };
}

function validateDeadline(deadline) {
    if (!deadline) return { valid: true }; // Opcjonalne pole
    
    // Sprawdź czy zawiera litery (nie powinno)
    if (/[a-zA-Z]/.test(deadline)) {
        return { valid: false, message: 'Pole "deadline" nie może zawierać liter. Użyj formatu YYYY-MM-DD' };
    }
    
    // Sprawdź format daty (YYYY-MM-DD)
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(deadline)) {
        return { valid: false, message: 'Pole "deadline" musi być w formacie YYYY-MM-DD (np. 2025-12-31)' };
    }
    
    return { valid: true };
}

function validateCategory(category) {
    if (!category) return { valid: true }; // Opcjonalne pole
    
    // Sprawdź limit znaków (10)
    if (category.length > 10) {
        return { valid: false, message: 'Pole "category" może zawierać maksymalnie 10 znaków' };
    }
    
    return { valid: true };
}

function validateCompleted(completed) {
    // Sprawdź czy to boolean
    if (completed !== undefined && typeof completed !== 'boolean') {
        return { valid: false, message: 'Pole "completed" musi być wartością true lub false' };
    }
    
    return { valid: true };
}

// 1. GET /health - Sprawdzenie statusu API
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString()
    });
});

// 2. GET /tasks - Pobranie wszystkich zadań
app.get('/tasks', async (req, res) => {
    try {
        const tasks = await readTasks();
        res.json(tasks);
    } catch (error) {
        console.error('Błąd odczytu zadań:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Nie udało się odczytać zadań'
        });
    }
});

// 3. POST /tasks - Dodanie nowego zadania
app.post('/tasks', async (req, res) => {
    try {
        // Sprawdź czy body jest obiektem
        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                error: 'Bad request',
                message: 'Ciało żądania musi być obiektem JSON'
            });
        }

        const { title, description, assignee, client, priority, deadline, category } = req.body;

        // Walidacja danych wejściowych
        if (!title || typeof title !== 'string' || title.trim() === '') {
            return res.status(400).json({
                error: 'Bad request',
                message: 'Pole "title" jest wymagane i nie może być puste'
            });
        }

        // Walidacja assignee
        const assigneeValidation = validateAssignee(assignee);
        if (!assigneeValidation.valid) {
            return res.status(400).json({
                error: 'Bad request',
                message: assigneeValidation.message
            });
        }

        // Walidacja deadline
        const deadlineValidation = validateDeadline(deadline);
        if (!deadlineValidation.valid) {
            return res.status(400).json({
                error: 'Bad request',
                message: deadlineValidation.message
            });
        }

        // Walidacja category
        const categoryValidation = validateCategory(category);
        if (!categoryValidation.valid) {
            return res.status(400).json({
                error: 'Bad request',
                message: categoryValidation.message
            });
        }

        const tasks = await readTasks();
        const newTask = {
            id: getNextId(tasks),
            title: title.trim(),
            description: description ? description.trim() : '',
            assignee: assignee ? assignee.trim() : '',
            client: client ? client.trim() : '',
            priority: priority || 'medium',
            deadline: deadline || '',
            category: category ? category.trim() : '',
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.push(newTask);
        await writeTasks(tasks);

        res.status(201).json(newTask);
    } catch (error) {
        console.error('Błąd dodawania zadania:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Nie udało się dodać zadania'
        });
    }
});

// 4. PUT /tasks/:id - Modyfikacja istniejącego zadania
app.put('/tasks/:id', async (req, res) => {
    try {
        // Sprawdź czy body jest obiektem
        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                error: 'Bad request',
                message: 'Ciało żądania musi być obiektem JSON'
            });
        }

        const taskId = parseInt(req.params.id);
        
        if (isNaN(taskId)) {
            return res.status(400).json({
                error: 'Bad request',
                message: 'ID zadania musi być liczbą'
            });
        }

        const tasks = await readTasks();
        const taskIndex = tasks.findIndex(task => task.id === taskId);

        if (taskIndex === -1) {
            return res.status(404).json({
                error: 'Task not found',
                id: taskId
            });
        }

        const { title, description, assignee, client, priority, deadline, category, completed } = req.body;
        const existingTask = tasks[taskIndex];

        // Aktualizacja tylko podanych pól
        if (title !== undefined) {
            if (typeof title !== 'string' || title.trim() === '') {
                return res.status(400).json({
                    error: 'Bad request',
                    message: 'Pole "title" nie może być puste'
                });
            }
            existingTask.title = title.trim();
        }

        if (description !== undefined) {
            existingTask.description = description ? description.trim() : '';
        }

        if (assignee !== undefined) {
            // Walidacja assignee
            const assigneeValidation = validateAssignee(assignee);
            if (!assigneeValidation.valid) {
                return res.status(400).json({
                    error: 'Bad request',
                    message: assigneeValidation.message
                });
            }
            existingTask.assignee = assignee ? assignee.trim() : '';
        }

        if (client !== undefined) {
            existingTask.client = client ? client.trim() : '';
        }

        if (priority !== undefined) {
            existingTask.priority = priority || 'medium';
        }

        if (deadline !== undefined) {
            // Walidacja deadline
            const deadlineValidation = validateDeadline(deadline);
            if (!deadlineValidation.valid) {
                return res.status(400).json({
                    error: 'Bad request',
                    message: deadlineValidation.message
                });
            }
            existingTask.deadline = deadline || '';
        }

        if (category !== undefined) {
            // Walidacja category
            const categoryValidation = validateCategory(category);
            if (!categoryValidation.valid) {
                return res.status(400).json({
                    error: 'Bad request',
                    message: categoryValidation.message
                });
            }
            existingTask.category = category ? category.trim() : '';
        }

        if (completed !== undefined) {
            // Walidacja completed
            const completedValidation = validateCompleted(completed);
            if (!completedValidation.valid) {
                return res.status(400).json({
                    error: 'Bad request',
                    message: completedValidation.message
                });
            }
            existingTask.completed = completed;
        }

        // Dodanie updatedAt jeśli coś się zmieniło
        existingTask.updatedAt = new Date().toISOString();

        await writeTasks(tasks);

        res.json(existingTask);
    } catch (error) {
        console.error('Błąd modyfikacji zadania:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Nie udało się zmodyfikować zadania'
        });
    }
});

// 5. DELETE /tasks/:id - Usunięcie zadania
app.delete('/tasks/:id', async (req, res) => {
    try {
        const taskId = parseInt(req.params.id);
        
        if (isNaN(taskId)) {
            return res.status(400).json({
                error: 'Bad request',
                message: 'ID zadania musi być liczbą'
            });
        }

        const tasks = await readTasks();
        const taskIndex = tasks.findIndex(task => task.id === taskId);

        if (taskIndex === -1) {
            return res.status(404).json({
                error: 'Task not found',
                id: taskId
            });
        }

        tasks.splice(taskIndex, 1);
        await writeTasks(tasks);

        res.json({
            message: 'Task deleted successfully',
            id: taskId
        });
    } catch (error) {
        console.error('Błąd usuwania zadania:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Nie udało się usunąć zadania'
        });
    }
});

// Obsługa nieznanych endpointów
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        message: `Endpoint ${req.method} ${req.path} nie istnieje`
    });
});

// Obsługa błędów globalnych
app.use((err, req, res, next) => {
    console.error('Błąd serwera:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: 'Wystąpił nieoczekiwany błąd serwera'
    });
});

// Uruchomienie serwera
app.listen(PORT, () => {
    console.log(`🚀 Serwer API działa na http://localhost:${PORT}`);
    console.log(`📁 Plik zadań: ${TASKS_FILE}`);
});

