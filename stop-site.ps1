param([switch]$Quiet)

# Stops the local Greenway site server started by start-site.ps1.
$ErrorActionPreference = 'SilentlyContinue'

$site      = Split-Path -Parent $MyInvocation.MyCommand.Path
$stateFile = Join-Path $site '.server.json'
$stopped   = $false

if (Test-Path $stateFile) {
    $state = Get-Content $stateFile -Raw | ConvertFrom-Json
    if ($state -and $state.pid) {
        $proc = Get-Process -Id $state.pid -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -like 'python*') {
            Stop-Process -Id $state.pid -Force -ErrorAction SilentlyContinue
            $stopped = $true
            if (-not $Quiet) { Write-Host "Server stopped (PID $($state.pid), port $($state.port))" }
        }
    }
    Remove-Item $stateFile -Force -ErrorAction SilentlyContinue
}

# Fallback: no pid file - try python processes holding our ports via netstat.
if (-not $stopped) {
    $lines = netstat -ano | Select-String -Pattern ':876[5-7]\s|:8770\s'
    foreach ($l in $lines) {
        $parts = ($l.Line -split '\s+') | Where-Object { $_ }
        $procId = $parts[-1]
        if ($procId -match '^\d+$') {
            $proc = Get-Process -Id ([int]$procId) -ErrorAction SilentlyContinue
            if ($proc -and $proc.ProcessName -like 'python*') {
                Stop-Process -Id ([int]$procId) -Force -ErrorAction SilentlyContinue
                $stopped = $true
                if (-not $Quiet) { Write-Host "Stopped python PID $procId" }
            }
        }
    }
}

if (-not $stopped -and -not $Quiet) { Write-Host "No running site server found." }
