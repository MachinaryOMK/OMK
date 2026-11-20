@echo off
title OMK.CMMS - Desktop Installer
setlocal
set "INSTALL_DIR=%LocalAppData%\OMK-CMMS"
set "LAUNCHER=%INSTALL_DIR%\OMK-CMMS-Launch.bat"
set "APP_URL=https://ais-pre-352ntda2v3qtfepayp2ja3-230557865965.us-west2.run.app"

echo ============================================================
echo   OMK.CMMS - Installing Standalone Desktop Shortcut
echo ============================================================
echo.

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

echo @echo off > "%LAUNCHER%"
echo setlocal >> "%LAUNCHER%"
echo set "APP_URL=%APP_URL%" >> "%LAUNCHER%"
echo if exist "%%ProgramFiles%%\Google\Chrome\Application\chrome.exe" ( start "" "%%ProgramFiles%%\Google\Chrome\Application\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"
echo if exist "%%ProgramFiles(x86)%%\Google\Chrome\Application\chrome.exe" ( start "" "%%ProgramFiles(x86)%%\Google\Chrome\Application\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"
echo if exist "%%LocalAppData%%\Google\Chrome\Application\chrome.exe" ( start "" "%%LocalAppData%%\Google\Chrome\Application\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"
echo if exist "%%ProgramFiles(x86)%%\Microsoft\Edge\Application\msedge.exe" ( start "" "%%ProgramFiles(x86)%%\Microsoft\Edge\Application\msedge.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"
echo if exist "%%ProgramFiles%%\Microsoft\Edge\Application\msedge.exe" ( start "" "%%ProgramFiles%%\Microsoft\Edge\Application\msedge.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"
echo start "" "%%APP_URL%%" >> "%LAUNCHER%"

set "VBS_FILE=%TEMP%\CreateOMKCMMSShortcut.vbs"
echo Set oWS = WScript.CreateObject("WScript.Shell") > "%VBS_FILE%"
echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\OMK-CMMS.lnk" >> "%VBS_FILE%"
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> "%VBS_FILE%"
echo oLink.TargetPath = "%LAUNCHER%" >> "%VBS_FILE%"
echo oLink.WorkingDirectory = "%INSTALL_DIR%" >> "%VBS_FILE%"
echo oLink.WindowStyle = 7 >> "%VBS_FILE%"
echo oLink.Description = "OMK.CMMS Industrial Maintenance System" >> "%VBS_FILE%"
echo oLink.Save >> "%VBS_FILE%"
cscript //nologo "%VBS_FILE%"
if exist "%VBS_FILE%" del /f /q "%VBS_FILE%"

echo [OK] Desktop shortcut 'OMK-CMMS' created successfully.
echo [OK] Launching OMK.CMMS...
call "%LAUNCHER%"
exit /b 0
