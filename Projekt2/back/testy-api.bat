@echo off
chcp 65001 >nul
echo ========================================
echo   Testy API - TODO Manager
echo ========================================
echo.

REM Sprawdzenie czy serwer działa
echo [1/20] Sprawdzanie połączenia z serwerem...
curl -s http://localhost:3000/health >nul 2>&1
if errorlevel 1 (
    echo ❌ BŁĄD: Serwer nie działa na http://localhost:3000
    echo 💡 Uruchom serwer: cd back ^&^& npm start
    echo 💡 Lub: cd back ^&^& start.bat
    pause
    exit /b 1
)
echo ✅ Serwer działa
echo.

REM Test 1: GET /health
echo [2/20] Test GET /health
curl -s http://localhost:3000/health
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się połączyć z serwerem
    exit /b 1
)
echo.
echo ✅ Test 1 zakończony pomyślnie
echo.

REM Test 2: GET /tasks
echo [3/20] Test GET /tasks
curl -s http://localhost:3000/tasks
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się pobrać zadań
    exit /b 1
)
echo.
echo ✅ Test 2 zakończony pomyślnie
echo.

REM Test 3: POST /tasks - poprawne zadanie
echo [4/20] Test POST /tasks (poprawne zadanie)
curl -s -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test zadanie\",\"description\":\"Opis testowy\"}"
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się dodać zadania
    exit /b 1
)
echo.
echo ✅ Test 3 zakończony pomyślnie
echo.

REM Test 4: POST /tasks - wszystkie pola
echo [5/20] Test POST /tasks (wszystkie pola)
curl -s -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Pełne zadanie\",\"description\":\"Opis\",\"assignee\":\"Jan\",\"client\":\"Firma\",\"priority\":\"high\",\"deadline\":\"2025-12-31\",\"category\":\"Pilne\"}"
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się dodać pełnego zadania
    exit /b 1
)
echo.
echo ✅ Test 4 zakończony pomyślnie
echo.

REM Test 5: POST /tasks - pusty tytuł (błąd 400)
echo [6/20] Test POST /tasks (pusty tytuł - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"\"}"
echo ✅ Test 5 zakończony (oczekiwany błąd 400)
echo.

REM Test 6: POST /tasks - assignee z cyframi (błąd 400)
echo [7/20] Test POST /tasks (assignee z cyframi - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\",\"assignee\":\"Jan123\"}"
echo ✅ Test 6 zakończony (oczekiwany błąd 400)
echo.

REM Test 7: POST /tasks - assignee za długie (błąd 400)
echo [8/20] Test POST /tasks (assignee za długie - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\",\"assignee\":\"Bardzo długie imię\"}"
echo ✅ Test 7 zakończony (oczekiwany błąd 400)
echo.

REM Test 8: POST /tasks - deadline z literami (błąd 400)
echo [9/20] Test POST /tasks (deadline z literami - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\",\"deadline\":\"2025-12-abc\"}"
echo ✅ Test 8 zakończony (oczekiwany błąd 400)
echo.

REM Test 9: POST /tasks - category za długie (błąd 400)
echo [10/20] Test POST /tasks (category za długie - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\",\"category\":\"Bardzo długa kategoria\"}"
echo ✅ Test 9 zakończony (oczekiwany błąd 400)
echo.

REM Test 10: POST /tasks - nieprawidłowy JSON (błąd 400)
echo [11/20] Test POST /tasks (nieprawidłowy JSON - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\",\"description\":invalid}"
echo ✅ Test 10 zakończony (oczekiwany błąd 400)
echo.

REM Test 11: PUT /tasks/:id - modyfikacja
echo [12/20] Test PUT /tasks/1 (modyfikacja zadania)
curl -s -X PUT http://localhost:3000/tasks/1 ^
  -H "Content-Type: application/json" ^
  -d "{\"completed\":true,\"title\":\"Zaktualizowane zadanie\"}"
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się zaktualizować zadania
    exit /b 1
)
echo.
echo ✅ Test 11 zakończony pomyślnie
echo.

REM Test 12: PUT /tasks/999 - nieistniejące zadanie (błąd 404)
echo [13/20] Test PUT /tasks/999 (nieistniejące zadanie - oczekiwany błąd 404)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X PUT http://localhost:3000/tasks/999 ^
  -H "Content-Type: application/json" ^
  -d "{\"completed\":true}"
echo ✅ Test 12 zakończony (oczekiwany błąd 404)
echo.

REM Test 13: PUT /tasks/:id - completed jako string (błąd 400)
echo [14/20] Test PUT /tasks/1 (completed jako string - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X PUT http://localhost:3000/tasks/1 ^
  -H "Content-Type: application/json" ^
  -d "{\"completed\":\"true\"}"
echo ✅ Test 13 zakończony (oczekiwany błąd 400)
echo.

REM Test 14: PUT /tasks/abc - nieprawidłowy ID (błąd 400)
echo [15/20] Test PUT /tasks/abc (nieprawidłowy ID - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X PUT http://localhost:3000/tasks/abc ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test\"}"
echo ✅ Test 14 zakończony (oczekiwany błąd 400)
echo.

REM Test 15: DELETE /tasks/:id
echo [16/20] Test DELETE /tasks/1
curl -s -X DELETE http://localhost:3000/tasks/1
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się usunąć zadania
    exit /b 1
)
echo.
echo ✅ Test 15 zakończony pomyślnie
echo.

REM Test 16: DELETE /tasks/999 - nieistniejące zadanie (błąd 404)
echo [17/20] Test DELETE /tasks/999 (nieistniejące zadanie - oczekiwany błąd 404)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X DELETE http://localhost:3000/tasks/999
echo ✅ Test 16 zakończony (oczekiwany błąd 404)
echo.

REM Test 17: GET /nieistnieje - nieprawidłowy endpoint (błąd 404)
echo [18/20] Test GET /nieistnieje (nieprawidłowy endpoint - oczekiwany błąd 404)
curl -s -w "\nHTTP Status: %%{http_code}\n" http://localhost:3000/nieistnieje
echo ✅ Test 17 zakończony (oczekiwany błąd 404)
echo.

REM Test 18: POST /tasks - pusty body (błąd 400)
echo [19/20] Test POST /tasks (pusty body - oczekiwany błąd 400)
curl -s -w "\nHTTP Status: %%{http_code}\n" -X POST http://localhost:3000/tasks ^
  -H "Content-Type: application/json" ^
  -d "{}"
echo ✅ Test 18 zakończony (oczekiwany błąd 400)
echo.

REM Test 19: GET /tasks - weryfikacja końcowa
echo [20/20] Test GET /tasks (weryfikacja końcowa)
curl -s http://localhost:3000/tasks
if errorlevel 1 (
    echo ❌ BŁĄD: Nie udało się pobrać zadań
    exit /b 1
)
echo.
echo ✅ Test 19 zakończony pomyślnie
echo.

echo ========================================
echo ✅ Wszystkie testy zakończone!
echo ========================================
echo.
echo Sprawdź powyższe wyniki. Testy z oczekiwanymi błędami (400, 404)
echo powinny pokazać odpowiednie komunikaty błędów.
echo.
pause

