@echo off
rem Chay may chu game tren may nay roi mo bang dieu khien. Lan dau tu cai thu vien vao thu muc .venv (can mang).
cd /d "%~dp0"
title Dua Bo - may chu (dong cua so nay la tat game)

set "PY="
py -3 --version >nul 2>nul && set "PY=py -3"
if not defined PY python --version >nul 2>nul && set "PY=python"
if not defined PY goto nopython

if not exist ".venv\Scripts\python.exe" (
  echo Lan dau chay: dang tao moi truong Python...
  %PY% -m venv .venv || goto fail
)
echo Dang kiem tra thu vien...
".venv\Scripts\python.exe" -m pip install -q --disable-pip-version-check -r requirements.txt || goto fail

echo.
echo Game chay o http://localhost:8090
echo Dien thoai cung Wi-Fi quet ma QR tren man hinh de vao choi.
echo Toi da 6 nguoi; cham mui ten cang nhanh, bo chay cang nhanh.
echo Dong cua so nay la tat game.
echo.
start "" http://localhost:8090
".venv\Scripts\python.exe" server.py --host 0.0.0.0
pause
exit /b

:nopython
echo Chua co Python. Cai Python 3.13 tu https://www.python.org/downloads/
echo Khi cai nho tich o "Add python.exe to PATH", cai xong bam dup lai file nay.
start "" https://www.python.org/downloads/
pause
exit /b

:fail
echo Cai thu vien bi loi. Kiem tra mang roi bam dup lai file nay.
pause
