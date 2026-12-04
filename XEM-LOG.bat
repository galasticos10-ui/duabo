@echo off
cd /d "%~dp0"
title Dua Bo - log su kien thoi gian thuc
echo Dang theo doi server.log. Bam Ctrl+C de dung xem log.
powershell -NoProfile -Command "Get-Content -Path '.\server.log' -Tail 30 -Wait -Encoding UTF8"
