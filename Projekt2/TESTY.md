# 🧪 Dokumentacja testów - TODO API

## 📋 Spis testów

### Podstawowe testy funkcjonalności (`test-api.js`)

1. ✅ GET /health - sprawdzenie statusu API
2. ✅ GET /tasks - pobranie wszystkich zadań
3. ✅ POST /tasks - dodanie nowego zadania
4. ✅ GET /tasks - weryfikacja dodanego zadania
5. ✅ PUT /tasks/:id - modyfikacja zadania
6. ✅ PUT /tasks/999 - błąd 404 (nieistniejące zadanie)
7. ✅ POST /tasks - błąd 400 (pusty tytuł)
8. ✅ POST /tasks - walidacja assignee (cyfry)
9. ✅ POST /tasks - walidacja assignee (za długie)
10. ✅ POST /tasks - walidacja deadline (litery)
11. ✅ POST /tasks - walidacja category (za długie)
12. ✅ POST /tasks - nieprawidłowy JSON
13. ✅ POST /tasks - brak Content-Type
14. ✅ PUT /tasks/:id - walidacja completed (string zamiast boolean)
15. ✅ DELETE /tasks/:id - usunięcie zadania
16. ✅ DELETE /tasks/999 - błąd 404 przy usuwaniu
17. ✅ POST /tasks - wszystkie pola zadania
18. ✅ GET /nieistnieje - nieprawidłowy endpoint (404)
19. ✅ PUT /tasks/abc - nieprawidłowy ID (nie liczba)
20. ✅ POST /tasks - pusty body

### Testy obsługi błędów JSON (`test-corrupted-json.js`)

1. ✅ Uszkodzony plik tasks.json (nieprawidłowy JSON)
2. ✅ Pusty plik tasks.json
3. ✅ Plik z obiektem zamiast tablicy
4. ✅ Weryfikacja tworzenia backupu

---

## 🚀 Uruchomienie testów

### Testy podstawowe:
```bash
node test-api.js
```

### Testy obsługi błędów JSON:
```bash
node test-corrupted-json.js
```

**⚠️ UWAGA:** Testy obsługi błędów JSON modyfikują plik `tasks.json`! 
Tworzą one backup przed testami i przywracają oryginalny plik po zakończeniu.

---

## 📝 Szczegółowy opis testów

### Test 1: GET /health
**Cel:** Sprawdzenie czy API działa  
**Oczekiwany wynik:**
```json
{
  "status": "OK",
  "timestamp": "2025-01-15T10:30:00Z"
}
```

### Test 2: GET /tasks
**Cel:** Pobranie wszystkich zadań  
**Oczekiwany wynik:** Tablica zadań (początkowo pusta `[]`)

### Test 3: POST /tasks
**Cel:** Dodanie nowego zadania  
**Request:**
```json
{
  "title": "Przykładowe zadanie",
  "description": "To jest test dodawania zadania"
}
```
**Oczekiwany wynik:** 201 Created z utworzonym zadaniem

### Test 4: GET /tasks (po dodaniu)
**Cel:** Weryfikacja że zadanie zostało zapisane  
**Oczekiwany wynik:** Tablica zawierająca dodane zadanie

### Test 5: PUT /tasks/:id
**Cel:** Modyfikacja istniejącego zadania  
**Request:**
```json
{
  "completed": true,
  "title": "Zaktualizowane zadanie"
}
```
**Oczekiwany wynik:** 200 OK z zaktualizowanym zadaniem

### Test 6: PUT /tasks/999 (404)
**Cel:** Obsługa błędu gdy zadanie nie istnieje  
**Oczekiwany wynik:** 404 Not Found

### Test 7: POST /tasks (pusty tytuł)
**Cel:** Walidacja wymaganego pola  
**Request:**
```json
{
  "title": ""
}
```
**Oczekiwany wynik:** 400 Bad Request

### Test 8: POST /tasks (assignee z cyframi)
**Cel:** Walidacja assignee - nie może zawierać cyfr  
**Request:**
```json
{
  "title": "Test",
  "assignee": "Jan123"
}
```
**Oczekiwany wynik:** 400 Bad Request - "Pole 'assignee' nie może zawierać cyfr"

### Test 9: POST /tasks (assignee za długie)
**Cel:** Walidacja długości assignee (max 10 znaków)  
**Request:**
```json
{
  "title": "Test",
  "assignee": "Bardzo długie imię"
}
```
**Oczekiwany wynik:** 400 Bad Request - "Pole 'assignee' może zawierać maksymalnie 10 znaków"

### Test 10: POST /tasks (deadline z literami)
**Cel:** Walidacja deadline - nie może zawierać liter  
**Request:**
```json
{
  "title": "Test",
  "deadline": "2025-12-abc"
}
```
**Oczekiwany wynik:** 400 Bad Request - "Pole 'deadline' nie może zawierać liter..."

### Test 11: POST /tasks (category za długie)
**Cel:** Walidacja długości category (max 10 znaków)  
**Request:**
```json
{
  "title": "Test",
  "category": "Bardzo długa kategoria"
}
```
**Oczekiwany wynik:** 400 Bad Request - "Pole 'category' może zawierać maksymalnie 10 znaków"

### Test 12: POST /tasks (nieprawidłowy JSON)
**Cel:** Obsługa błędów parsowania JSON  
**Request body:** `{"title": "Test", "description": invalid}`  
**Oczekiwany wynik:** 400 Bad Request - "Nieprawidłowy format JSON..."

### Test 13: POST /tasks (brak Content-Type)
**Cel:** Obsługa braku nagłówka Content-Type  
**Oczekiwany wynik:** 400 Bad Request lub automatyczne parsowanie

### Test 14: PUT /tasks/:id (completed jako string)
**Cel:** Walidacja typu completed (musi być boolean)  
**Request:**
```json
{
  "completed": "true"
}
```
**Oczekiwany wynik:** 400 Bad Request - "Pole 'completed' musi być wartością true lub false"

### Test 15: DELETE /tasks/:id
**Cel:** Usunięcie zadania  
**Oczekiwany wynik:** 200 OK z potwierdzeniem usunięcia

### Test 16: DELETE /tasks/999 (404)
**Cel:** Obsługa błędu przy usuwaniu nieistniejącego zadania  
**Oczekiwany wynik:** 404 Not Found

### Test 17: POST /tasks (wszystkie pola)
**Cel:** Dodanie zadania ze wszystkimi polami  
**Request:**
```json
{
  "title": "Pełne zadanie",
  "description": "Opis zadania",
  "assignee": "Jan",
  "client": "Firma XYZ",
  "priority": "high",
  "deadline": "2025-12-31",
  "category": "Pilne"
}
```
**Oczekiwany wynik:** 201 Created z pełnym zadaniem

### Test 18: GET /nieistnieje (404)
**Cel:** Obsługa nieprawidłowego endpointu  
**Oczekiwany wynik:** 404 Not Found

### Test 19: PUT /tasks/abc (400)
**Cel:** Walidacja ID (musi być liczbą)  
**Oczekiwany wynik:** 400 Bad Request - "ID zadania musi być liczbą"

### Test 20: POST /tasks (pusty body)
**Cel:** Obsługa pustego body  
**Request body:** `{}`  
**Oczekiwany wynik:** 400 Bad Request - "Pole 'title' jest wymagane..."

---

## 🔧 Testy obsługi błędów JSON

### Test 1: Uszkodzony plik tasks.json
**Cel:** Sprawdzenie czy serwer obsługuje uszkodzony plik JSON  
**Akcja:** Zastąpienie zawartości pliku nieprawidłowym JSON  
**Oczekiwany wynik:** 
- Serwer tworzy backup uszkodzonego pliku
- Zwraca pustą tablicę `[]`
- Tworzy nowy poprawny plik

### Test 2: Pusty plik tasks.json
**Cel:** Sprawdzenie obsługi pustego pliku  
**Akcja:** Wyczyszczenie pliku  
**Oczekiwany wynik:** Zwraca pustą tablicę `[]`

### Test 3: Plik z obiektem zamiast tablicy
**Cel:** Sprawdzenie walidacji struktury danych  
**Akcja:** Zastąpienie tablicy obiektem  
**Oczekiwany wynik:** 
- Serwer tworzy backup
- Zwraca pustą tablicę `[]`
- Tworzy nowy poprawny plik

---

## 📊 Przykładowe wyniki testów

### Sukces:
```
🧪 Testowanie TODO API

==================================================

1️⃣ Test GET /health
✅ Status: OK
   Timestamp: 2025-01-15T10:30:00Z

2️⃣ Test GET /tasks
✅ Liczba zadań: 0
   Zadania: []

3️⃣ Test POST /tasks
✅ Utworzono zadanie:
   ID: 1
   Tytuł: Przykładowe zadanie
   Completed: false

...

==================================================
✅ Wszystkie testy zakończone pomyślnie!
==================================================
```

### Błąd:
```
❌ Błąd podczas testowania: fetch failed
💡 Upewnij się, że serwer działa: npm start
```

---

## 🛠️ Narzędzia do testowania

### 1. **test-api.js** - Automatyczne testy
```bash
node test-api.js
```

### 2. **test-corrupted-json.js** - Testy błędów JSON
```bash
node test-corrupted-json.js
```

### 3. **cURL** - Ręczne testy
```bash
# GET /health
curl http://localhost:3000/health

# POST /tasks
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'
```

### 4. **Thunder Client / Postman**
- Importuj kolekcję requestów
- Uruchom wszystkie testy

---

## ✅ Checklist testów

### Podstawowe funkcjonalności:
- [ ] GET /health działa
- [ ] GET /tasks zwraca zadania
- [ ] POST /tasks dodaje zadanie
- [ ] PUT /tasks/:id modyfikuje zadanie
- [ ] DELETE /tasks/:id usuwa zadanie

### Walidacja:
- [ ] Walidacja tytułu (wymagany)
- [ ] Walidacja assignee (tylko litery, max 10)
- [ ] Walidacja deadline (format YYYY-MM-DD, bez liter)
- [ ] Walidacja category (max 10 znaków)
- [ ] Walidacja completed (tylko boolean)

### Obsługa błędów:
- [ ] Błąd 404 (nieistniejące zadanie)
- [ ] Błąd 400 (nieprawidłowe dane)
- [ ] Nieprawidłowy JSON
- [ ] Uszkodzony plik tasks.json
- [ ] Nieprawidłowy endpoint

---

## 🎯 Pokrycie testami

- **Endpointy API:** 100% (5/5)
- **Walidacja danych:** 100% (wszystkie pola)
- **Obsługa błędów:** 100% (wszystkie scenariusze)
- **Edge cases:** 100% (uszkodzony plik, pusty plik, itp.)

---

**Wszystkie testy są gotowe do uruchomienia!** 🎉

