@echo off
chcp 65001 > nul
title ARANET CMMS - سامانه جامع مدیریت و نگهداری ماشین‌آلات صنعتی
color 0B
cls
echo ====================================================================
echo        ARANET CMMS Enterprise - Industrial Fleet Management         
echo               سامانه هوشمند مدیریت نت و ماشین‌آلات                  
echo ====================================================================
echo.
echo در حال اجرای نسخه دسکتاپ برنامه با بالاترین سرعت...
echo Target URL: https://ais-dev-b4t74ltuw37lvrje6ycpqu-563727340542.us-east1.run.app
echo.

set APP_URL=https://ais-dev-b4t74ltuw37lvrje6ycpqu-563727340542.us-east1.run.app

:: 1. Search for Google Chrome
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    echo [OK] اجرای مستقل با موتور Google Chrome...
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1400,900
    exit
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    echo [OK] اجرای مستقل با موتور Google Chrome (x86)...
    start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1400,900
    exit
)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
    echo [OK] اجرای مستقل با موتور Google Chrome User...
    start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1400,900
    exit
)

:: 2. Search for Microsoft Edge
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    echo [OK] اجرای مستقل با موتور Microsoft Edge...
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1400,900
    exit
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    echo [OK] اجرای مستقل با موتور Microsoft Edge (x64)...
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1400,900
    exit
)

:: 3. Fallback to default browser
echo [INFO] در حال باز کردن در مرورگر پیش‌فرض سیستم...
start "" "%APP_URL%"
exit
