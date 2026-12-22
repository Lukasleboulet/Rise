@echo off
chcp 65001 >nul
cd /d "%~dp0"
title RISE Self-Esteem (apercu de l'application)
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js n'est pas installe sur ce PC.
  echo  Installez la version LTS depuis https://nodejs.org puis relancez ce fichier.
  echo.
  start https://nodejs.org
  pause
  exit /b
)
echo.
echo  Apercu de l'application RISE sur http://localhost:5173
echo  Elle utilise les comptes de riseselfesteem.com.
echo  Fermez cette fenetre pour arreter.
echo.
start "" http://localhost:5173
node dev.js
pause
