@echo off
chcp 65001 >nul
cd /d "%~dp0"
title RISE Self-Esteem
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
echo  RISE Self-Esteem demarre sur http://localhost:3000
echo  Le premier compte cree devient le compte coach (administrateur).
echo  Les paiements sont simules (mode demo).
echo  Fermez cette fenetre pour arreter le site.
echo.
start "" http://localhost:3000
node server.js
pause
