# ✅ Walidacja danych - Dokumentacja

## 📋 Zaimplementowane walidacje

### 1. **Walidacja URL**

**Lokalizacja:** `app.js` - funkcja `validateUrl()`

**Zasady:**
- ✅ URL musi zaczynać się od `http://` lub `https://`
- ✅ Sprawdzanie przed każdym requestem API
- ✅ Komunikat błędu: "Nieprawidłowy adres URL: [url]. URL musi zaczynać się od http:// lub https://"

**Przykład:**
```javascript
// ❌ Błędny URL
apiUrl: 'localhost:3000'  // Brak protokołu
→ Błąd: "Nieprawidłowy adres URL: localhost:3000/tasks..."

// ✅ Poprawny URL
apiUrl: 'http://localhost:3000'
→ Działa poprawnie
```

---

### 2. **Walidacja pola "assignee" (Wykonawca)**

**Zasady:**
- ✅ **Nie może zawierać cyfr** - tylko litery (w tym polskie znaki)
- ✅ **Maksymalnie 10 znaków**
- ✅ Pole opcjonalne (może być puste)

**Frontend:**
- HTML: `pattern="[A-Za-zĄąĆćĘęŁłŃńÓóŚśŹźŻż\s]*"` + `maxlength="10"`
- JavaScript: funkcja `validateAssignee()`

**Backend:**
- Funkcja `validateAssignee()` w `server.js` i `server.py`

**Przykłady:**
```javascript
// ❌ Błędne wartości
assignee: "Jan123"        // Zawiera cyfry
→ Błąd: "Pole 'Wykonawca' nie może zawierać cyfr"

assignee: "Jan Kowalski"  // 12 znaków (za długie)
→ Błąd: "Pole 'Wykonawca' może zawierać maksymalnie 10 znaków"

// ✅ Poprawne wartości
assignee: "Jan"           // OK
assignee: "Anna"          // OK
assignee: "Marek"         // OK
assignee: ""              // OK (opcjonalne)
```

---

### 3. **Walidacja pola "deadline" (Deadline)**

**Zasady:**
- ✅ **Nie może zawierać liter** - tylko cyfry i myślniki
- ✅ **Format: YYYY-MM-DD** (np. 2025-12-31)
- ✅ **Data nie może być w przeszłości**
- ✅ Pole opcjonalne (może być puste)

**Frontend:**
- HTML: `pattern="\d{4}-\d{2}-\d{2}"` (dla datepicker)
- JavaScript: funkcja `validateDeadline()`

**Backend:**
- Funkcja `validateDeadline()` w `server.js` i `server.py`

**Przykłady:**
```javascript
// ❌ Błędne wartości
deadline: "2025-12-abc"   // Zawiera litery
→ Błąd: "Pole 'Deadline' nie może zawierać liter. Użyj formatu YYYY-MM-DD"

deadline: "2024-01-01"    // Data w przeszłości
→ Błąd: "Data deadline nie może być w przeszłości"

deadline: "25-12-31"      // Zły format
→ Błąd: "Pole 'Deadline' musi być w formacie YYYY-MM-DD (np. 2025-12-31)"

// ✅ Poprawne wartości
deadline: "2025-12-31"    // OK
deadline: "2026-01-15"    // OK
deadline: ""              // OK (opcjonalne)
```

---

### 4. **Walidacja pola "category" (Kategoria)**

**Zasady:**
- ✅ **Maksymalnie 10 znaków**
- ✅ Pole opcjonalne (może być puste)

**Frontend:**
- HTML: `maxlength="10"`
- JavaScript: funkcja `validateCategory()`

**Backend:**
- Funkcja `validateCategory()` w `server.js` i `server.py`

**Przykłady:**
```javascript
// ❌ Błędne wartości
category: "Bardzo długa kategoria"  // 21 znaków
→ Błąd: "Pole 'Kategoria' może zawierać maksymalnie 10 znaków"

// ✅ Poprawne wartości
category: "Pilne"         // OK
category: "Projekt"       // OK
category: ""              // OK (opcjonalne)
```

---

### 5. **Walidacja pola "completed" (Status)**

**Zasady:**
- ✅ **Tylko wartości: `true` lub `false`** (boolean)
- ✅ Nie akceptuje: `"true"`, `"false"`, `1`, `0`, `"yes"`, itp.

**Backend:**
- Funkcja `validateCompleted()` w `server.js` i `server.py`

**Przykłady:**
```javascript
// ❌ Błędne wartości
completed: "true"         // String zamiast boolean
→ Błąd: "Pole 'completed' musi być wartością true lub false"

completed: 1              // Liczba zamiast boolean
→ Błąd: "Pole 'completed' musi być wartością true lub false"

// ✅ Poprawne wartości
completed: true           // OK
completed: false          // OK
```

---

## 🔍 Gdzie działa walidacja?

### Frontend (app.js):
1. ✅ **Przy dodawaniu zadania** - `handleAddTask()`
2. ✅ **Przy edycji zadania** - `handleSaveEdit()`
3. ✅ **W HTML** - atrybuty `pattern` i `maxlength`
4. ✅ **Przy sprawdzaniu URL** - `apiRequest()` i `checkApiConnection()`

### Backend (server.js / server.py):
1. ✅ **POST /tasks** - przy dodawaniu zadania
2. ✅ **PUT /tasks/:id** - przy edycji zadania

---

## 📝 Przykłady komunikatów błędów

### Walidacja URL:
```
"Nieprawidłowy adres URL: localhost:3000/tasks. URL musi zaczynać się od http:// lub https://"
```

### Walidacja assignee:
```
"Pole 'Wykonawca' nie może zawierać cyfr"
"Pole 'Wykonawca' może zawierać maksymalnie 10 znaków"
```

### Walidacja deadline:
```
"Pole 'Deadline' nie może zawierać liter. Użyj formatu YYYY-MM-DD"
"Pole 'Deadline' musi być w formacie YYYY-MM-DD (np. 2025-12-31)"
"Data deadline nie może być w przeszłości"
```

### Walidacja category:
```
"Pole 'Kategoria' może zawierać maksymalnie 10 znaków"
```

### Walidacja completed:
```
"Pole 'completed' musi być wartością true lub false"
```

---

## 🎯 Testowanie walidacji

### Test 1: Walidacja URL
```javascript
// W konsoli przeglądarki:
TodoApp.apiUrl = 'localhost:3000';  // Błędny URL
TodoApp.checkApiConnection();
// Powinien pokazać: "Nieprawidłowy adres URL..."
```

### Test 2: Walidacja assignee
```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","assignee":"Jan123"}'
# Powinien zwrócić: 400 Bad Request - "Pole 'assignee' nie może zawierać cyfr"
```

### Test 3: Walidacja deadline
```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","deadline":"2025-12-abc"}'
# Powinien zwrócić: 400 Bad Request - "Pole 'deadline' nie może zawierać liter..."
```

### Test 4: Walidacja category
```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","category":"Bardzo długa kategoria"}'
# Powinien zwrócić: 400 Bad Request - "Pole 'category' może zawierać maksymalnie 10 znaków"
```

### Test 5: Walidacja completed
```bash
curl -X PUT http://localhost:3000/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"completed":"true"}'
# Powinien zwrócić: 400 Bad Request - "Pole 'completed' musi być wartością true lub false"
```

---

## ✅ Podsumowanie

**Wszystkie wymagane walidacje zostały zaimplementowane:**

- ✅ Walidacja URL (http:// lub https://)
- ✅ Walidacja assignee (tylko litery, max 10 znaków)
- ✅ Walidacja deadline (tylko format YYYY-MM-DD, bez liter, nie w przeszłości)
- ✅ Walidacja category (max 10 znaków)
- ✅ Walidacja completed (tylko true/false)

**Walidacja działa na:**
- ✅ Frontend (JavaScript + HTML)
- ✅ Backend (Node.js + Python)

**Komunikaty błędów są:**
- ✅ Czytelne dla użytkownika
- ✅ Informacyjne (mówią co jest nie tak)
- ✅ Spójne między frontend i backend

---

**Wszystko gotowe!** 🎉

