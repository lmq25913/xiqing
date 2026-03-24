@echo off
title 西青政法平台数据可视化服务

REM 检查Python是否已安装
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误：未检测到Python环境，请先安装Python
    pause
    exit /b 1
)

REM 检查是否存在虚拟环境
if not exist venv\ (
    echo 正在创建虚拟环境...
    python -m venv venv
)

REM 激活虚拟环境
call venv\Scripts\activate

REM 安装依赖
echo 正在安装依赖...
pip install flask flask-cors pymysql python-dotenv



REM 启动服务（后台运行）
start "" python app.py

REM 等待服务启动
timeout /t 3 >nul

REM 打开默认浏览器访问网站
start http://127.0.0.1:5000/

echo 服务已启动，浏览器将自动打开
pause