@echo off
setlocal
rem "Yonetici olarak calistir" klasoru System32 yapar; komutlar betigin klasorunde calismali
cd /d "%~dp0"
title AstroChroma - Tek Dosya PC (.exe) Olusturucu

echo ============================================================
echo   AstroChroma Tek Dosya Portable (.exe) Derleme Araci
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [HATA] Node.js bulunamadi. Lutfen https://nodejs.org adresinden LTS surumunu kurun.
  pause
  exit /b 1
)

echo [1/3] Bagimliliklar kontrol ediliyor...
call npm install
if %errorlevel% neq 0 (
  echo [HATA] npm install basarisiz oldu.
  pause
  exit /b 1
)

echo.
echo [2/3] Web DSP + Masaustu paketi derleniyor...
call npm run build:exe
if %errorlevel% neq 0 (
  echo [HATA] .exe paketleme sirasinda hata olustu.
  pause
  exit /b 1
)

echo.
echo [3/3] Tamamlandi! Tek dosya .exe hazir:
echo       release\AstroChroma-1.0.0-Portable.exe
echo.
if exist release explorer release
pause
