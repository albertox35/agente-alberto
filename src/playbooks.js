"use strict";

function step(title, shell, command, options={}) {
  return { title, shell, command, cwd: options.cwd || null, continueOnError: options.continueOnError !== false };
}

function getPlaybook(name, config) {
  const evolution = config.projects?.evolution_api || "E:\\Users\\user\\Documents\\n8n_viajes\\Evolution_API";
  const n8n = config.projects?.n8n_base || "E:\\Users\\user\\Documents\\n8n_viajes";

  const books = {
    "docker-diagnostic": {
      title: "Diagnóstico de Docker",
      steps: [
        step("Versión Docker","cmd","docker version"),
        step("Información Docker","cmd","docker info"),
        step("Contextos","cmd","docker context ls"),
        step("Contenedores","cmd","docker ps -a"),
        step("Compose","cmd","docker compose version"),
        step("Procesos y servicios","powershell","Get-Process '*docker*' -ErrorAction SilentlyContinue | Select Id,ProcessName,StartTime | Format-Table -AutoSize | Out-String; Get-Service '*docker*' -ErrorAction SilentlyContinue | Select Status,Name,DisplayName,StartType | Format-Table -AutoSize | Out-String"),
        step("WSL estado","cmd","wsl --status"),
        step("WSL distribuciones","cmd","wsl -l -v")
      ]
    },
    "evolution-api-diagnostic": {
      title: "Diagnóstico de Evolution API",
      steps: [
        step("Archivos","powershell",`Get-ChildItem -LiteralPath '${evolution}' -Force | Select Mode,Length,LastWriteTime,Name | Format-Table -AutoSize | Out-String`),
        step("Config Compose","cmd","docker compose config",{cwd:evolution}),
        step("Estado servicios","cmd","docker compose ps -a",{cwd:evolution}),
        step("Logs API","cmd","docker compose logs --tail=180 api",{cwd:evolution}),
        step("Logs PostgreSQL","cmd","docker compose logs --tail=100 evolution-postgres",{cwd:evolution}),
        step("Logs Redis","cmd","docker compose logs --tail=100 evolution-redis",{cwd:evolution})
      ]
    },
    "n8n-diagnostic": {
      title: "Diagnóstico de n8n",
      steps: [
        step("Puerto 5678","powershell","Get-NetTCPConnection -LocalPort 5678 -ErrorAction SilentlyContinue | Select State,LocalAddress,LocalPort,OwningProcess | Format-Table -AutoSize | Out-String"),
        step("Procesos n8n y node","powershell","Get-Process n8n,node -ErrorAction SilentlyContinue | Select Id,ProcessName,StartTime,Path | Format-Table -AutoSize | Out-String"),
        step("Contenedores n8n","cmd",'docker ps -a --filter "name=n8n"'),
        step("Archivos Compose","powershell",`Get-ChildItem -LiteralPath '${n8n}' -Recurse -Depth 3 -Include 'docker-compose.yml','docker-compose.yaml','compose.yml','compose.yaml' -ErrorAction SilentlyContinue | Select FullName,LastWriteTime | Format-Table -AutoSize | Out-String`)
      ]
    },
    "python-diagnostic": {
      title: "Diagnóstico de Python",
      steps: [
        step("Python","cmd","python --version && where.exe python"),
        step("Lanzador py","cmd","py --list-paths"),
        step("Python 3.13","cmd",'py -3.13 -c "import sys; print(sys.version); print(sys.executable)"'),
        step("Pip","cmd","py -3.13 -m pip --version")
      ]
    },
    "windows-diagnostic": {
      title: "Diagnóstico de Windows",
      steps: [
        step("Sistema","powershell","Get-CimInstance Win32_OperatingSystem | Select Caption,Version,BuildNumber,OSArchitecture,LastBootUpTime | Format-List | Out-String"),
        step("Memoria","powershell","Get-CimInstance Win32_OperatingSystem | Select TotalVisibleMemorySize,FreePhysicalMemory | Format-List | Out-String"),
        step("Discos","powershell","Get-Volume | Select DriveLetter,FileSystemLabel,FileSystem,HealthStatus,SizeRemaining,Size | Format-Table -AutoSize | Out-String"),
        step("Red","cmd","ipconfig /all")
      ]
    }
  };
  return books[name] || null;
}

function allowedPlaybooks() {
  return ["docker-diagnostic","evolution-api-diagnostic","n8n-diagnostic","python-diagnostic","windows-diagnostic"];
}
module.exports = { getPlaybook, allowedPlaybooks };
