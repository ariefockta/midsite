# Jalankan migrasi DB di container Postgres Insforge.

$ErrorActionPreference = "Stop"

$container = "midsite-postgres"
$db = "insforge"
$user = "postgres"

$migrationsDir = Join-Path $PSScriptRoot "..\insforge\migrations"
$migrations = Get-ChildItem -Path $migrationsDir -Filter "*.sql" | Sort-Object Name

if ($migrations.Count -eq 0) {
    Write-Host "Tidak ada file migrasi di $migrationsDir" -ForegroundColor Yellow
    exit 0
}

$running = docker ps --format "{{.Names}}" 2>$null
if ($running -notcontains $container) {
    Write-Host "Container '$container' tidak berjalan. Jalankan 'npm run dev:up' dulu." -ForegroundColor Red
    exit 1
}

foreach ($file in $migrations) {
    Write-Host ("--> Menjalankan " + $file.Name + "...") -ForegroundColor Cyan
    Get-Content $file.FullName -Raw | docker exec -i $container psql -U $user -d $db -v ON_ERROR_STOP=1
    if ($LASTEXITCODE -ne 0) {
        Write-Host ("    GAGAL: " + $file.Name) -ForegroundColor Red
        exit 1
    }
    Write-Host "    OK" -ForegroundColor Green
}

Write-Host ""
Write-Host "Semua migrasi selesai." -ForegroundColor Green
