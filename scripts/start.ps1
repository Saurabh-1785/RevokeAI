# Windows launcher. Loads REVOKE_* settings from a local .env, then builds and starts the app.
# Run: powershell -ExecutionPolicy Bypass -File scripts\start.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Assert-Success($step) {
    if ($LASTEXITCODE -ne 0) { throw "$step failed (exit $LASTEXITCODE)" }
}

if (Test-Path .env) {
    foreach ($line in Get-Content .env) {
        if ($line -match '^\s*(REVOKE_[A-Z_]+)\s*=\s*(.*?)\s*$' -and $Matches[2]) {
            Set-Item "env:$($Matches[1])" $Matches[2].Trim('"', "'")
        }
    }
}

$python = ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    if (Get-Command uv -ErrorAction SilentlyContinue) { uv venv --python ">=3.11" } else { python -m venv .venv }
    Assert-Success "Creating .venv"
}
& $python -c "import sys; sys.exit(sys.version_info < (3, 11))"
Assert-Success "Python 3.11 or newer is required. Delete .venv, install it and retry. Version check"
if (Get-Command uv -ErrorAction SilentlyContinue) {
    uv pip install --python $python -r requirements.txt
} else {
    & $python -m pip install -r requirements.txt
}
Assert-Success "Installing Python packages"
npm.cmd --prefix frontend ci --no-audit --no-fund
Assert-Success "Installing frontend packages"
npm.cmd --prefix frontend run build
Assert-Success "Building the frontend"

$port = if ($env:REVOKE_PORT) { $env:REVOKE_PORT } else { "8000" }
& $python -m uvicorn backend.main:create_app --factory --host 127.0.0.1 --port $port --workers 1 --no-access-log
