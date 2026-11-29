# Pist Single-Line Verification Script (dev-workflow VERIFY Gate)
# Runs deterministic engine tests, async API tests, Faz A directory/entitlement tests, and frontend production build.
$ErrorActionPreference = "Stop"

# Python yorumlayicisi: once $env:PIST_PYTHON, sonra varsayilan Python 3.13 kurulum yolu, en son PATH'teki python.
$Python = $env:PIST_PYTHON
if (-not $Python) {
    $DefaultPython = Join-Path $env:LOCALAPPDATA "Programs\Python\Python313\python.exe"
    if (Test-Path $DefaultPython) { $Python = $DefaultPython } else { $Python = "python" }
}
Write-Host ">>> Python: $Python" -ForegroundColor DarkGray

Write-Host ">>> [1/4] Calistiriliyor: Deterministik Finans Motoru Testleri..." -ForegroundColor Cyan
& $Python backend/test_engine.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "Motor testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [2/4] Calistiriliyor: FastAPI Asenkron Endpoint Testleri..." -ForegroundColor Cyan
& $Python backend/test_api_async.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "API endpoint testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [3/4] Calistiriliyor: Faz A Dizin, Gizlilik ve Yetki Testleri (AC-11 / AC-12)..." -ForegroundColor Cyan
& $Python backend/test_directory_entitlements.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "Dizin ve yetki testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [3b/4] Calistiriliyor: KVKK - LLM'e Giden Metinde Kisisel Veri Maskeleme Testleri..." -ForegroundColor Cyan
& $Python -X utf8 backend/test_pii_mask.py
if ($LASTEXITCODE -ne 0) {
    Write-Error "PII maskeleme testleri basarisiz oldu!"
    exit 1
}

Write-Host "`n>>> [4/4] Calistiriliyor: Frontend TypeScript & Vite Uretim Derlemesi..." -ForegroundColor Cyan
npm --prefix frontend run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Frontend build basarisiz oldu!"
    exit 1
}

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host " [PIST VERIFY KAPISI: YESIL] Tum testler ve derleme basarili!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
exit 0
