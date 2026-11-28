# Pist Single-Line Verification Script (dev-workflow VERIFY Gate)
# Runs deterministic engine tests, async API tests, and frontend production build.
$ErrorActionPreference = "Stop"

Write-Host ">>> [1/3] Calistiriliyor: Deterministik Finans Motoru Testleri..." -ForegroundColor Cyan
& "C:\Users\htgzl\AppData\Local\Programs\Python\Python313\python.exe" backend/test_engine.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "Motor testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [2/3] Calistiriliyor: FastAPI Asenkron Endpoint Testleri..." -ForegroundColor Cyan
& "C:\Users\htgzl\AppData\Local\Programs\Python\Python313\python.exe" backend/test_api_async.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "API endpoint testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [3/3] Calistiriliyor: Frontend TypeScript & Vite Uretim Derlemesi..." -ForegroundColor Cyan
npm --prefix frontend run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Frontend build basarisiz oldu!"
    exit 1
}

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host " [PIST VERIFY KAPISI: YESIL] Tum testler ve derleme basarili!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
exit 0
