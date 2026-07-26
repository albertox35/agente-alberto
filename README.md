# Agente Alberto

Agente técnico local para Windows conectado a GitHub como canal de tareas y resultados.

## Flujo
1. Se crea una tarea JSON en `tasks/pending`.
2. El agente local la detecta.
3. Solicita autorización en la computadora.
4. Ejecuta un playbook permitido.
5. Publica el resultado en `results`.

## Requisitos
- Windows 10 u 11
- Node.js 20 o superior
- Git

## Instalación
```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
powershell -ExecutionPolicy Bypass -File .\configurar_github.ps1
```

Después:
```text
iniciar_agente.bat
```

## Playbooks iniciales
- docker-diagnostic
- evolution-api-diagnostic
- n8n-diagnostic
- python-diagnostic
- windows-diagnostic

Nunca subas `config.local.json`, tokens o claves.
