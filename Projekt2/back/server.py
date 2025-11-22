# TODO API - REST API Menadżera Zadań (Python)
# Alternatywna wersja dla użytkowników bez Node.js

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import json
import os
import re
from datetime import datetime

app = Flask(__name__)

# CORS - w produkcji należy ograniczyć do konkretnych domen
allowed_origins = os.getenv('ALLOWED_ORIGINS', 'http://localhost:8080,http://127.0.0.1:8080').split(',')
CORS(app, origins=allowed_origins if os.getenv('NODE_ENV') == 'production' else '*')

# Rate limiting - ochrona przed spamowaniem API
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["100 per 15 minutes"]
)

TASKS_FILE = 'tasks.json'

# Funkcja pomocnicza do odczytu zadań z pliku
def read_tasks():
    try:
        if os.path.exists(TASKS_FILE):
            with open(TASKS_FILE, 'r', encoding='utf-8') as f:
                data = f.read()
                
                # Sprawdź czy plik nie jest pusty
                if not data or data.strip() == '':
                    write_tasks([])
                    return []
                
                try:
                    parsed = json.loads(data)
                    
                    # Sprawdź czy to lista
                    if not isinstance(parsed, list):
                        print('Plik tasks.json nie zawiera listy. Tworzenie nowego pliku.')
                        # Utwórz backup
                        backup_file = f'{TASKS_FILE}.backup.{int(datetime.now().timestamp())}'
                        try:
                            import shutil
                            shutil.copy2(TASKS_FILE, backup_file)
                            print(f'Utworzono backup uszkodzonego pliku: {backup_file}')
                        except Exception as backup_error:
                            print(f'Nie udało się utworzyć backupu: {backup_error}')
                        write_tasks([])
                        return []
                    
                    return parsed
                except json.JSONDecodeError as parse_error:
                    # Błąd parsowania JSON - plik jest uszkodzony
                    print(f'Błąd parsowania JSON w tasks.json: {parse_error}')
                    # Utwórz backup
                    backup_file = f'{TASKS_FILE}.backup.{int(datetime.now().timestamp())}'
                    try:
                        import shutil
                        shutil.copy2(TASKS_FILE, backup_file)
                        print(f'Utworzono backup uszkodzonego pliku: {backup_file}')
                    except Exception as backup_error:
                        print(f'Nie udało się utworzyć backupu: {backup_error}')
                    # Utwórz nowy pusty plik
                    write_tasks([])
                    return []
        else:
            # Jeśli plik nie istnieje, stwórz pustą tablicę
            write_tasks([])
            return []
    except IOError as e:
        print(f'Błąd odczytu pliku: {e}')
        return []

# Funkcja pomocnicza do zapisu zadań do pliku
def write_tasks(tasks):
    try:
        with open(TASKS_FILE, 'w', encoding='utf-8') as f:
            json.dump(tasks, f, indent=2, ensure_ascii=False)
    except IOError as e:
        print(f'Błąd zapisu do pliku: {e}')
        raise

# Funkcja pomocnicza do generowania następnego ID
def get_next_id(tasks):
    if not tasks:
        return 1
    return max(task['id'] for task in tasks) + 1

# Funkcje walidacji danych
def validate_assignee(assignee):
    if not assignee:
        return {'valid': True}  # Opcjonalne pole
    
    # Sprawdź czy zawiera cyfry
    if re.search(r'\d', assignee):
        return {'valid': False, 'message': 'Pole "assignee" nie może zawierać cyfr'}
    
    # Sprawdź limit znaków (10)
    if len(assignee) > 10:
        return {'valid': False, 'message': 'Pole "assignee" może zawierać maksymalnie 10 znaków'}
    
    return {'valid': True}

def validate_deadline(deadline):
    if not deadline:
        return {'valid': True}  # Opcjonalne pole
    
    # Sprawdź czy zawiera litery (nie powinno)
    if re.search(r'[a-zA-Z]', deadline):
        return {'valid': False, 'message': 'Pole "deadline" nie może zawierać liter. Użyj formatu YYYY-MM-DD'}
    
    # Sprawdź format daty (YYYY-MM-DD)
    date_pattern = r'^\d{4}-\d{2}-\d{2}$'
    if not re.match(date_pattern, deadline):
        return {'valid': False, 'message': 'Pole "deadline" musi być w formacie YYYY-MM-DD (np. 2025-12-31)'}
    
    return {'valid': True}

def validate_category(category):
    if not category:
        return {'valid': True}  # Opcjonalne pole
    
    # Sprawdź limit znaków (10)
    if len(category) > 10:
        return {'valid': False, 'message': 'Pole "category" może zawierać maksymalnie 10 znaków'}
    
    return {'valid': True}

def validate_completed(completed):
    # Sprawdź czy to boolean
    if completed is not None and not isinstance(completed, bool):
        return {'valid': False, 'message': 'Pole "completed" musi być wartością true lub false'}
    
    return {'valid': True}

# Logging middleware - logowanie requestów (tylko w development)
@app.before_request
def log_request():
    if os.getenv('NODE_ENV') != 'production':
        print(f"{datetime.now().isoformat()} - {request.method} {request.path}")

# 1. GET /health - Sprawdzenie statusu API
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'OK',
        'timestamp': datetime.utcnow().isoformat() + 'Z'
    })

# 2. GET /tasks - Pobranie wszystkich zadań
@app.route('/tasks', methods=['GET'])
def get_tasks():
    try:
        tasks = read_tasks()
        return jsonify(tasks)
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': 'Nie udało się odczytać zadań'
        }), 500

# 3. POST /tasks - Dodanie nowego zadania
@app.route('/tasks', methods=['POST'])
@limiter.limit("100 per 15 minutes")
def create_task():
    try:
        # Sprawdź czy request ma JSON
        if not request.is_json:
            return jsonify({
                'error': 'Bad request',
                'message': 'Żądanie musi zawierać dane w formacie JSON (Content-Type: application/json)'
            }), 400
        
        try:
            data = request.get_json()
        except Exception as e:
            return jsonify({
                'error': 'Bad request',
                'message': f'Nieprawidłowy format JSON: {str(e)}'
            }), 400
        
        # Sprawdź czy data jest obiektem
        if not data or not isinstance(data, dict):
            return jsonify({
                'error': 'Bad request',
                'message': 'Ciało żądania musi być obiektem JSON'
            }), 400
        
        # Walidacja danych wejściowych
        if 'title' not in data:
            return jsonify({
                'error': 'Bad request',
                'message': 'Pole "title" jest wymagane'
            }), 400
        
        title = data.get('title', '').strip()
        if not title:
            return jsonify({
                'error': 'Bad request',
                'message': 'Pole "title" nie może być puste'
            }), 400
        
        assignee = data.get('assignee', '').strip()
        deadline = data.get('deadline', '')
        category = data.get('category', '').strip()
        
        # Walidacja assignee
        assignee_validation = validate_assignee(assignee)
        if not assignee_validation['valid']:
            return jsonify({
                'error': 'Bad request',
                'message': assignee_validation['message']
            }), 400
        
        # Walidacja deadline
        deadline_validation = validate_deadline(deadline)
        if not deadline_validation['valid']:
            return jsonify({
                'error': 'Bad request',
                'message': deadline_validation['message']
            }), 400
        
        # Walidacja category
        category_validation = validate_category(category)
        if not category_validation['valid']:
            return jsonify({
                'error': 'Bad request',
                'message': category_validation['message']
            }), 400
        
        tasks = read_tasks()
        new_task = {
            'id': get_next_id(tasks),
            'title': title,
            'description': data.get('description', '').strip(),
            'assignee': data.get('assignee', '').strip(),
            'client': data.get('client', '').strip(),
            'priority': data.get('priority', 'medium'),
            'deadline': data.get('deadline', ''),
            'category': data.get('category', '').strip(),
            'completed': False,
            'createdAt': datetime.utcnow().isoformat() + 'Z'
        }
        
        tasks.append(new_task)
        write_tasks(tasks)
        
        return jsonify(new_task), 201
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': 'Nie udało się dodać zadania'
        }), 500

# 4. PUT /tasks/:id - Modyfikacja istniejącego zadania
@app.route('/tasks/<int:task_id>', methods=['PUT'])
@limiter.limit("100 per 15 minutes")
def update_task(task_id):
    try:
        # Sprawdź czy request ma JSON
        if not request.is_json:
            return jsonify({
                'error': 'Bad request',
                'message': 'Żądanie musi zawierać dane w formacie JSON (Content-Type: application/json)'
            }), 400
        
        try:
            data = request.get_json()
        except Exception as e:
            return jsonify({
                'error': 'Bad request',
                'message': f'Nieprawidłowy format JSON: {str(e)}'
            }), 400
        
        # Sprawdź czy data jest obiektem
        if not data or not isinstance(data, dict):
            return jsonify({
                'error': 'Bad request',
                'message': 'Ciało żądania musi być obiektem JSON'
            }), 400
        
        tasks = read_tasks()
        task_index = next((i for i, task in enumerate(tasks) if task['id'] == task_id), None)
        
        if task_index is None:
            return jsonify({
                'error': 'Task not found',
                'id': task_id
            }), 404
        
        data = request.get_json()
        existing_task = tasks[task_index]
        
        # Aktualizacja tylko podanych pól
        if 'title' in data:
            title = data['title'].strip()
            if not title:
                return jsonify({
                    'error': 'Bad request',
                    'message': 'Pole "title" nie może być puste'
                }), 400
            existing_task['title'] = title
        
        if 'description' in data:
            existing_task['description'] = data['description'].strip() if data['description'] else ''
        
        if 'assignee' in data:
            assignee_val = data['assignee'].strip() if data['assignee'] else ''
            assignee_validation = validate_assignee(assignee_val)
            if not assignee_validation['valid']:
                return jsonify({
                    'error': 'Bad request',
                    'message': assignee_validation['message']
                }), 400
            existing_task['assignee'] = assignee_val
        
        if 'client' in data:
            existing_task['client'] = data['client'].strip() if data['client'] else ''
        
        if 'priority' in data:
            existing_task['priority'] = data.get('priority', 'medium')
        
        if 'deadline' in data:
            deadline_val = data.get('deadline', '')
            deadline_validation = validate_deadline(deadline_val)
            if not deadline_validation['valid']:
                return jsonify({
                    'error': 'Bad request',
                    'message': deadline_validation['message']
                }), 400
            existing_task['deadline'] = deadline_val
        
        if 'category' in data:
            category_val = data['category'].strip() if data['category'] else ''
            category_validation = validate_category(category_val)
            if not category_validation['valid']:
                return jsonify({
                    'error': 'Bad request',
                    'message': category_validation['message']
                }), 400
            existing_task['category'] = category_val
        
        if 'completed' in data:
            completed_validation = validate_completed(data['completed'])
            if not completed_validation['valid']:
                return jsonify({
                    'error': 'Bad request',
                    'message': completed_validation['message']
                }), 400
            existing_task['completed'] = data['completed']
        
        # Dodanie updatedAt jeśli coś się zmieniło
        existing_task['updatedAt'] = datetime.utcnow().isoformat() + 'Z'
        
        write_tasks(tasks)
        
        return jsonify(existing_task)
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': 'Nie udało się zmodyfikować zadania'
        }), 500

# 5. DELETE /tasks/:id - Usunięcie zadania
@app.route('/tasks/<int:task_id>', methods=['DELETE'])
@limiter.limit("100 per 15 minutes")
def delete_task(task_id):
    try:
        tasks = read_tasks()
        task_index = next((i for i, task in enumerate(tasks) if task['id'] == task_id), None)
        
        if task_index is None:
            return jsonify({
                'error': 'Task not found',
                'id': task_id
            }), 404
        
        tasks.pop(task_index)
        write_tasks(tasks)
        
        return jsonify({
            'message': 'Task deleted successfully',
            'id': task_id
        })
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': 'Nie udało się usunąć zadania'
        }), 500

# Obsługa nieznanych endpointów
@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'error': 'Not found',
        'message': 'Endpoint nie istnieje'
    }), 404

# Obsługa błędów globalnych
@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'error': 'Internal server error',
        'message': 'Wystąpił nieoczekiwany błąd serwera'
    }), 500

if __name__ == '__main__':
    print('🚀 Serwer API działa na http://localhost:3000')
    print(f'📁 Plik zadań: {os.path.abspath(TASKS_FILE)}')
    app.run(host='0.0.0.0', port=3000, debug=True)

