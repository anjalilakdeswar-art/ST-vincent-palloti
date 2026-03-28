# Start YojnaAI (PowerShell)
$nodePath = "C:\Program Files\nodejs"
$env:PATH = "$nodePath;$env:PATH"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Starting YojnaAI Application" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Start Backend
Write-Host "`n[1/2] Starting Backend on port 3001..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\ST vincent palloti\YojnaAI\server'; `$env:PATH = 'C:\Program Files\nodejs;' + `$env:PATH; & 'C:\Program Files\nodejs\node.exe' index.js"

Start-Sleep -Seconds 3

# Start Frontend
Write-Host "[2/2] Starting Frontend on port 3000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'd:\ST vincent palloti\YojnaAI\client'; `$env:PATH = 'C:\Program Files\nodejs;' + `$env:PATH; & 'C:\Program Files\nodejs\node.exe' node_modules\vite\bin\vite.js --port 3000"

Write-Host "`n==========================================" -ForegroundColor Green
Write-Host "  YojnaAI is starting up!" -ForegroundColor Green
Write-Host "  Backend:  http://localhost:3001/api/health" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host "`nIMPORTANT: Set your OpenAI key in .env file first!" -ForegroundColor Red
