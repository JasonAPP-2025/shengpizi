@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动「生僻字速查表」本地服务：http://127.0.0.1:8765/
echo 保持本窗口打开即可使用；关闭窗口或按 Ctrl+C 停止服务。
start "" "http://127.0.0.1:8765/"
python -m http.server 8765 --bind 127.0.0.1
