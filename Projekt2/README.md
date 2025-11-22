# 📋 TODO Manager - Aplikacja do zarządzania zadaniami

**Autor:** Szymon Dyl  
**Grupa:** INI3  
**Data:** 2025

---

## 📁 Struktura projektu

Projekt został podzielony na dwa główne foldery:

```
Projekt2/
├── front/              # Frontend aplikacji
│   ├── index.html     # Główny plik HTML
│   ├── app.js         # Logika aplikacji (JavaScript)
│   └── style.css      # Style CSS
│
├── back/              # Backend API
│   ├── server.js      # Serwer Node.js (Express)
│   ├── server.py      # Serwer Python (Flask) - alternatywa
│   ├── package.json   # Zależności Node.js
│   ├── requirements.txt # Zależności Python
│   ├── tasks.json     # Baza danych (JSON)
│   ├── start.bat      # Skrypt uruchomienia Node.js
│   ├── start-python.bat # Skrypt uruchomienia Python
│   └── testy-api.bat  # Testy API
│
└── README.md          # Ten plik
```

---

## 🚀 Szybki start

### 1. Uruchomienie backendu

#### Opcja A: Node.js (zalecane)
```bash
cd back
npm install
npm start
```
Lub użyj skryptu:
```bash
cd back
start.bat
```

#### Opcja B: Python
```bash
cd back
pip install -r requirements.txt
python server.py
```
Lub użyj skryptu:
```bash
cd back
start-python.bat
```

Backend będzie dostępny na: **http://localhost:3000**

### 2. Uruchomienie frontendu

Otwórz plik `front/index.html` w przeglądarce:
- Kliknij dwukrotnie na `front/index.html`
- Lub użyj serwera lokalnego (np. Live Server w VS Code)

---

## 📋 Funkcjonalności

### Frontend:
- ✅ Dodawanie zadań z pełnymi szczegółami
- ✅ Edycja zadań
- ✅ Usuwanie zadań
- ✅ Oznaczanie zadań jako wykonane
- ✅ Filtrowanie (wszystkie, aktywne, zakończone)
- ✅ Wyszukiwanie zadań
- ✅ Sortowanie (data utworzenia, priorytet, deadline)
- ✅ Dark mode
- ✅ Responsywny design

### Backend API:
- ✅ `GET /health` - Sprawdzenie statusu API
- ✅ `GET /tasks` - Pobranie wszystkich zadań
- ✅ `POST /tasks` - Dodanie nowego zadania
- ✅ `PUT /tasks/:id` - Modyfikacja zadania
- ✅ `DELETE /tasks/:id` - Usunięcie zadania

---

## 🔧 Wymagania

### Backend (Node.js):
- Node.js 18+ (lub Python 3.8+)
- npm (lub pip)

### Frontend:
- Nowoczesna przeglądarka (Chrome, Firefox, Edge, Safari)
- Połączenie z internetem (dla Materialize CSS i fontów)

---

## 📝 Instalacja

### Backend - Node.js:
```bash
cd back
npm install
```

### Backend - Python:
```bash
cd back
pip install -r requirements.txt
```

---

## 🧪 Testowanie

### Testy API:
```bash
cd back
testy-api.bat
```

Lub ręcznie:
```bash
curl http://localhost:3000/health
curl http://localhost:3000/tasks
```

---

## 📚 Dokumentacja

Szczegółowa dokumentacja znajduje się w plikach:
- `CODE_REVIEW_PROFESOR.md` - Code review dla profesora
- `WALIDACJA_DANYCH.md` - Dokumentacja walidacji
- `TESTY.md` - Dokumentacja testów

---

## 🔒 Bezpieczeństwo

- ✅ Rate limiting (100 requestów/15 min)
- ✅ Walidacja danych wejściowych
- ✅ CORS configuration
- ✅ Obsługa błędów JSON
- ✅ Backup uszkodzonych plików

---

## 🎨 Technologie

### Frontend:
- HTML5
- CSS3 (Custom Properties, Dark Mode)
- JavaScript (ES6+, async/await)
- Materialize CSS

### Backend:
- Node.js + Express.js
- Python + Flask (alternatywa)
- JSON (baza danych)

---

## 📊 Struktura danych

### Zadanie (Task):
```json
{
  "id": 1,
  "title": "Tytuł zadania",
  "description": "Opis zadania",
  "assignee": "Jan",
  "client": "Firma XYZ",
  "priority": "high",
  "deadline": "2025-12-31",
  "category": "Pilne",
  "completed": false,
  "createdAt": "2025-01-15T10:30:00.000Z",
  "updatedAt": "2025-01-15T10:30:00.000Z"
}
```

---

## 🐛 Rozwiązywanie problemów

### Backend nie uruchamia się:
1. Sprawdź czy port 3000 jest wolny
2. Sprawdź czy wszystkie zależności są zainstalowane
3. Sprawdź logi w konsoli

### Frontend nie łączy się z backendem:
1. Upewnij się, że backend działa na http://localhost:3000
2. Sprawdź konsolę przeglądarki (F12)
3. Sprawdź czy CORS jest poprawnie skonfigurowany

### Błędy walidacji:
- Sprawdź `WALIDACJA_DANYCH.md` dla szczegółów walidacji
- Upewnij się, że dane są w poprawnym formacie

---

## 📝 Licencja

ISC

---

## 👤 Autor

**Szymon Dyl**  
Grupa: INI3

---

*Ostatnia aktualizacja: 2025*
