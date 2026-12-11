@echo off
rem ================================================================
rem  Prototipos UNI - copia local de la demo (doble clic, sin internet)
rem  Sirve la carpeta out\ en http://127.0.0.1:4723/ con Node (sin
rem  dependencias ni internet) y abre el navegador cuando ya responde.
rem  Si la demo ya estaba abierta, solo abre el navegador sobre ella.
rem  Para cerrar: cerrar esta ventana (o Ctrl+C).
rem  Solo caracteres ASCII en este archivo.
rem ================================================================
setlocal
pushd "%~dp0"
if errorlevel 1 (
  echo.
  echo  No se pudo entrar a la carpeta de la demo.
  echo.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  No se encuentra Node.js en este equipo.
  echo  Instala Node.js desde https://nodejs.org y vuelve a abrir este archivo.
  echo.
  pause
  popd
  exit /b 1
)

if not exist "out\index.html" (
  echo.
  echo  No se encuentra la copia compilada: falta out\index.html
  echo  Primero hay que compilar con:  npm run build
  echo.
  pause
  popd
  exit /b 1
)

node "scripts\servir-demo.mjs" %*
set CODIGO=%ERRORLEVEL%

if "%CODIGO%"=="0" goto fin
rem 2 = puerto ocupado por otro programa, 3 = falta out\ (el servidor ya lo explico)
if "%CODIGO%"=="2" goto pausa
if "%CODIGO%"=="3" goto pausa
echo.
echo  El servidor de la demo se detuvo con un error. Codigo %CODIGO%.
:pausa
echo.
pause

:fin
popd
endlocal & exit /b %CODIGO%
