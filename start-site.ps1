param([switch]$NoOpen)

# Greenway site launcher: starts a local server (if needed) and opens the site.
# ASCII-only on purpose: safe under Windows PowerShell 5.1 without BOM.

$ErrorActionPreference = 'SilentlyContinue'

$site    = Split-Path -Parent $MyInvocation.MyCommand.Path
$stateFile = Join-Path $site '.server.json'
$port    = 8765
$url     = "http://127.0.0.1:$port/index.html"

function Open-Site([string]$u) {
    if (-not $NoOpen) { Start-Process $u }
}

function Test-SiteUp {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 -Uri $url
        return ($r.StatusCode -eq 200)
    } catch {
        return $false
    }
}

function Find-Python {
    $candidates = @(
        "C:\Users\kormi\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
        "C:\Python312\python.exe",
        "C:\Python311\python.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { return $c }
    }
    $cmd = Get-Command python.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $cmd = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    return $null
}

# 1. Already running? Just open.
if (Test-SiteUp) {
    Open-Site $url
    exit 0
}

$python = Find-Python

# 2. No Python at all: open the page straight from disk.
if (-not $python) {
    Open-Site (Join-Path $site "index.html")
    exit 0
}

# 3. Start the server (fallback ports in case 8765 is busy).
$ports = @($port, 8766, 8767, 8770)
foreach ($p in $ports) {
    $url = "http://127.0.0.1:$p/index.html"
    if (Test-SiteUp) { Open-Site $url; exit 0 }

    $proc = Start-Process -FilePath $python `
        -ArgumentList @('-m','http.server',"$p",'--bind','127.0.0.1','--directory',$site) `
        -WindowStyle Hidden -PassThru

    for ($i = 0; $i -lt 24; $i++) {
        Start-Sleep -Milliseconds 250
        if (Test-SiteUp) {
            @{ pid = $proc.Id; port = $p; url = $url } |
                ConvertTo-Json | Set-Content -Path $stateFile -Encoding UTF8
            Open-Site $url
            exit 0
        }
    }
    # this port did not work out - kill and try next
    if ($proc) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
}

# 4. Fallback: file://
Open-Site (Join-Path $site "index.html")
