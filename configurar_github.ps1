$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$configPath = ".\config.local.json"
if (-not (Test-Path $configPath)) {
    Copy-Item ".\config.example.json" $configPath
}

$config = Get-Content $configPath -Raw | ConvertFrom-Json

Write-Host "=== Configuración de GitHub ===" -ForegroundColor Cyan
Write-Host "Usa un Fine-grained personal access token limitado al repositorio agente-alberto."
Write-Host "Permisos: Metadata Read y Contents Read and Write."
Write-Host "El token no se mostrará ni se subirá a Git."

$secureToken = Read-Host "Pega el token de GitHub" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
try {
    $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}

if ([string]::IsNullOrWhiteSpace($token)) {
    throw "No se proporcionó token."
}

$config.github.token = $token
$config | ConvertTo-Json -Depth 10 | Set-Content $configPath -Encoding UTF8

$headers = @{
    Authorization = "Bearer $token"
    Accept = "application/vnd.github+json"
    "X-GitHub-Api-Version" = "2022-11-28"
    "User-Agent" = "Agente-Alberto"
}

$url = "https://api.github.com/repos/$($config.github.owner)/$($config.github.repo)"
$response = Invoke-RestMethod -Uri $url -Headers $headers -Method Get

Write-Host "Conexión correcta con $($response.full_name)." -ForegroundColor Green
