# Pist Single-Line Verification Script (dev-workflow VERIFY Gate)
# Runs deterministic engine tests, async API tests, and frontend production build.
$ErrorActionPreference = "Stop"

# Python yorumlayicisi: once $env:PIST_PYTHON, sonra varsayilan Python 3.13 kurulum yolu, en son PATH'teki python.
$Python = $env:PIST_PYTHON
if (-not $Python) {
    $DefaultPython = Join-Path $env:LOCALAPPDATA "Programs\Python\Python313\python.exe"
    if (Test-Path $DefaultPython) { $Python = $DefaultPython } else { $Python = "python" }
}
Write-Host ">>> Python: $Python" -ForegroundColor DarkGray

Write-Host ">>> [1/3] Calistiriliyor: Deterministik Finans Motoru Testleri..." -ForegroundColor Cyan
& $Python backend/test_engine.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "Motor testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [2/3] Calistiriliyor: FastAPI Asenkron Endpoint Testleri..." -ForegroundColor Cyan
& $Python backend/test_api_async.py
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
