@echo off
rem Mo game trong cua so rieng. Phai chay CHOI-GAME.bat truoc.
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
start "" "%EDGE%" --app="http://localhost:8090/?fit=1" --window-size=565,1015 --autoplay-policy=no-user-gesture-required
