param([switch]$NoOpen)

# Greenway concepts launcher: ensures the site server runs and opens /concepts/index.html
# ASCII-only on purpose: safe under Windows PowerShell 5.1 without BOM.

$ErrorActionPreference = 'SilentlyContinue'

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$site = Split-Path -Parent $here
$page = Join-Path $here 'index.html'
$ports = @(8765, 8766, 8767, 8770, 8771)

function Test-Url([string]$u) {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 -Uri $u
        return ($r.StatusCode -eq 200)
    } catch {
        return $false
    }
}

function Find-Open([switch]$Verbose_Only) {
    foreach ($p in $ports) {
        $u = "http://127.0.0.1:$p/concepts/index.html"
        if (Test-Url $u) { return $u }
    }
    return $null
}

function Open-Page([string]$u) {
    if (-not $NoOpen) { Start-Process $u }
}

# 1. server already serves the section
$u = Find-Open
if ($u) { Open-Page $u; exit 0 }

# 2. start the site server (it opens nothing), then look again
$starter = Join-Path $site 'start-site.ps1'
if (Test-Path $starter) {
    $logOut = Join-Path $here '_server-start.log'
    $logErr = Join-Path $here '_server-start.err'
    Start-Process -FilePath 'powershell.exe' `
        -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', $starter, '-NoOpen') `
        -WindowStyle Hidden -RedirectStandardOutput $logOut -RedirectStandardError $logErr | Out-Null
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 250
        $u = Find-Open
        if ($u) { Open-Page $u; exit 0 }
    }
}

# 3. fallback: open straight from disk (i18n.js works over file://)
Open-Page $page

