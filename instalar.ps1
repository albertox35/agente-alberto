$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "=== Instalando Agente Alberto ===" -ForegroundColor Cyan

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host "Node.js no está disponible en PATH." -ForegroundColor Red
    Write-Host "Instálalo con: winget install OpenJS.NodeJS.LTS" -ForegroundColor Yellow
    exit 1
}

$versionText = & node.exe --version
Write-Host "Node detectado: $versionText" -ForegroundColor Green

$major = [int](($versionText -replace '^v','').Split('.')[0])
if ($major -lt 20) {
    throw "Se requiere Node.js 20 o superior."
}

& node.exe --check ".\src\index.js"
if ($LASTEXITCODE -ne 0) { throw "Error en src\index.js" }

& node.exe --check ".\src\github.js"
if ($LASTEXITCODE -ne 0) { throw "Error en src\github.js" }

& node.exe --check ".\src\executor.js"
if ($LASTEXITCODE -ne 0) { throw "Error en src\executor.js" }

& node.exe --check ".\src\playbooks.js"
if ($LASTEXITCODE -ne 0) { throw "Error en src\playbooks.js" }

New-Item -ItemType Directory -Force -Path ".\logs" | Out-Null
New-Item -ItemType Directory -Force -Path ".\state" | Out-Null

if (-not (Test-Path ".\config.local.json")) {
    Copy-Item ".\config.example.json" ".\config.local.json"
}

Write-Host "Instalación terminada correctamente." -ForegroundColor Green
Write-Host "Ahora ejecuta configurar_github.ps1"
