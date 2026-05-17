# Script de Inicializacao Robusta (SEM DOCKER) - Agenda Flow SaaS

Write-Host "--- Verificando Pre-requisitos Locais ---" -ForegroundColor Cyan

# 0. Limpar Portas (3000 e 3001)
Write-Host "Limpando processos antigos nas portas 3000 e 3001..." -ForegroundColor Gray
try {
    Get-NetTCPConnection -LocalPort 3000, 3001 -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
} catch { }

# 1. Preparar Banco de Dados (MODO RECUPERACAO)
try {
    Write-Host "1. Regenerando Cliente Prisma e Banco de Dados Local..." -ForegroundColor Cyan
    Set-Location backend
    
    # Limpar qualquer cache do Prisma que possa estar corrompido
    if (Test-Path "node_modules\.prisma") { Remove-Item -Recurse -Force "node_modules\.prisma" }
    
    Write-Host "   -> Gerando Cliente Prisma..." -ForegroundColor Gray
    npx prisma generate --schema prisma/schema.prisma
    
    Write-Host "   -> Sincronizando Schema com MySQL Local..." -ForegroundColor Gray
    npx prisma db push --accept-data-loss --schema prisma/schema.prisma
    
    Write-Host "   -> Populando Dados (Seed)..." -ForegroundColor Gray
    npx ts-node prisma/seed.ts
    
    Set-Location ..
} catch {
    Write-Host "AVISO NO BANCO: $_" -ForegroundColor Yellow
    Write-Host "Certifique-se de que o MySQL local (porta 3306) está rodando." -ForegroundColor Red
    Set-Location ..
}

# 2. Disparar Servidores
Write-Host "2. Disparando Servidores (aguardando sinal de vida)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location backend; npm run start:dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location frontend; npm run dev"

# 3. Aguardar Sinal de Vida (Health Check estendido)
$maxRetries = 30
$checkCount = 0
$backendReady = $false

Write-Host "Aguardando resposta do servidor (http://localhost:3001/api/health)..." -ForegroundColor Gray
while ($checkCount -lt $maxRetries -and -not $backendReady) {
    try {
        $response = Invoke-RestMethod -Uri "http://localhost:3001/api/health" -Method Get -ErrorAction Stop
        if ($response.status -eq "ok") {
            $backendReady = $true
            Write-Host "`n✅ SISTEMA ONLINE E PRONTO!" -ForegroundColor Green
        }
    } catch {
        Write-Host "." -NoNewline -ForegroundColor Gray
        $checkCount++
        Start-Sleep -Seconds 4
    }
}

if (-not $backendReady) {
    Write-Host "`nAVISO: O servidor esta demorando mais que o normal, abrindo navegador assim mesmo..." -ForegroundColor Yellow
}

# 4. Abrir App
Start-Process "http://localhost:3000"

Write-Host "--- AGENDA FLOW MONITORADO (VERSÃO LOCAL) ---" -ForegroundColor Cyan
