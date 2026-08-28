# Script de Inicializacao Docker - Agenda Flow SaaS

Write-Host "--- Verificando Pre-Requisitos Docker ---" -ForegroundColor Cyan

# 0. Confirmar Docker e configuracao
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "ERRO: Docker nao foi encontrado no PATH." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path ".env")) {
    Write-Host "ERRO: arquivo .env nao encontrado na raiz do projeto." -ForegroundColor Red
    exit 1
}

# 1. Iniciar a infraestrutura e as aplicacoes no Docker
try {
    Write-Host "1. Construindo e iniciando os containers..." -ForegroundColor Cyan
    docker compose -f docker-compose.yml up -d --build
    if ($LASTEXITCODE -ne 0) { throw "Falha ao iniciar o Docker Compose." }
} catch {
    Write-Host "ERRO NO DOCKER: $_" -ForegroundColor Red
    exit 1
}

# 2. Aguardar sinal de vida do backend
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
    Write-Host "`nAVISO: O backend esta demorando mais que o normal, abrindo navegador assim mesmo..." -ForegroundColor Yellow
}

# 3. Abrir aplicacao
Start-Process "http://localhost:3000"

Write-Host "--- AGENDA FLOW ONLINE VIA DOCKER ---" -ForegroundColor Cyan
docker compose -f docker-compose.yml ps
