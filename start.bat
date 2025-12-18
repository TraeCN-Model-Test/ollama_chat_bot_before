@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

:: Ollama 聊天机器人启动脚本 (Windows)
:: 提供一键启动、环境检查和状态管理功能

:: 颜色定义
for /F %%a in ('echo prompt $E ^| cmd') do set "ESC=%%a"
set "RED=%ESC%[0;31m"
set "GREEN=%ESC%[0;32m"
set "YELLOW=%ESC%[1;33m"
set "BLUE=%ESC%[0;34m"
set "NC=%ESC%[0m"

:: 配置
set "APP_NAME=Ollama 聊天机器人"
set "PYTHON_VERSION=3.10"
set "PORT=8000"
set "HOST=0.0.0.0"

:: 日志函数
:log_info
    echo %BLUE%[INFO]%NC% %1
    goto :eof

:log_success
    echo %GREEN%[SUCCESS]%NC% %1
    goto :eof

:log_warning
    echo %YELLOW%[WARNING]%NC% %1
    goto :eof

:log_error
    echo %RED%[ERROR]%NC% %1
    goto :eof

:: 检查命令是否存在
:command_exists
    where %1 >nul 2>&1
    if !errorlevel! equ 0 (
        exit /b 0
    ) else (
        exit /b 1
    )

:: 检查 Python 版本
:check_python_version
    call :log_info "检查 Python 版本..."
    
    call :command_exists python
    if !errorlevel! neq 0 (
        call :log_error "未找到 Python，请先安装 Python %PYTHON_VERSION% 或更高版本"
        call :log_info "下载地址: https://www.python.org/downloads/"
        pause
        exit /b 1
    )
    
    for /f "tokens=2" %%i in ('python --version 2^>^&1') do set "PYTHON_VER=%%i"
    for /f "tokens=1,2 delims=." %%a in ("!PYTHON_VER!") do (
        set "PYTHON_MAJOR=%%a"
        set "PYTHON_MINOR=%%b"
    )
    
    if !PYTHON_MAJOR! lss 3 ( 
        call :log_error "Python 版本过低: !PYTHON_VER!，需要 %PYTHON_VERSION% 或更高版本"
        pause
        exit /b 1
    )
    
    if !PYTHON_MAJOR! equ 3 ( 
        if !PYTHON_MINOR! lss 10 ( 
            call :log_error "Python 版本过低: !PYTHON_VER!，需要 %PYTHON_VERSION% 或更高版本"
            pause
            exit /b 1
        )
    )
    
    call :log_success "Python 版本检查通过: !PYTHON_VER!"
    exit /b 0

:: 检查 Ollama
:check_ollama
    call :log_info "检查 Ollama 服务..."
    
    call :command_exists ollama
    if !errorlevel! neq 0 (
        call :log_error "未找到 Ollama，请先安装 Ollama"
        call :log_info "下载地址: https://ollama.com/download"
        pause
        exit /b 1
    )
    
    :: 检查 Ollama 服务是否运行
    curl -s http://localhost:11434 >nul 2>&1
    if !errorlevel! neq 0 (
        call :log_warning "Ollama 服务未运行，正在启动..."
        start ollama
        
        :: 等待服务启动
        call :log_info "等待 Ollama 服务启动..."
        timeout /t 5 /nobreak >nul
        
        curl -s http://localhost:11434 >nul 2>&1
        if !errorlevel! neq 0 (
            call :log_error "无法启动 Ollama 服务，请手动启动 Ollama"
            pause
            exit /b 1
        )
    )
    
    call :log_success "Ollama 服务检查通过"
    exit /b 0

:: 检查 Llama 3.1 模型
:check_llama_model
    call :log_info "检查 Llama 3.1 模型..."
    
    ollama list | findstr /i "llama3.1:latest" >nul 2>&1
    if !errorlevel! neq 0 (
        call :log_warning "未找到 llama3.1:latest 模型，正在下载..."
        call :log_info "这可能需要几分钟时间，取决于您的网络速度"
        
        ollama pull llama3.1:latest
        if !errorlevel! neq 0 (
            call :log_error "Llama 3.1 模型下载失败"
            pause
            exit /b 1
        )
        call :log_success "Llama 3.1 模型下载成功"
    ) else (
        call :log_success "Llama 3.1 模型检查通过"
    )
    exit /b 0

:: 安装依赖
:install_dependencies
    call :log_info "检查并安装依赖..."
    
    if exist "requirements.txt" (
        call :log_info "使用 requirements.txt 安装依赖"
        pip install -q -r requirements.txt
    ) else if exist "pyproject.toml" (
        call :log_info "使用 pyproject.toml 安装依赖"
        call :command_exists poetry
        if !errorlevel! equ 0 (
            poetry install
        ) else (
            call :log_warning "未找到 poetry，使用 pip 安装"
            pip install -q -e .
        )
    ) else (
        call :log_error "未找到依赖文件 (requirements.txt 或 pyproject.toml)"
        pause
        exit /b 1
    )
    
    call :log_success "依赖安装完成"
    exit /b 0

:: 启动应用
:start_application
    call :log_info "启动 %APP_NAME%..."
    call :log_info "应用将在 http://%HOST%:%PORT% 启动"
    call :log_info "按 Ctrl+C 停止应用"
    echo.
    
    :: 检查是否使用 poetry
    if exist "pyproject.toml" (
        call :command_exists poetry
        if !errorlevel! equ 0 (
            poetry run python main.py
        ) else (
            python main.py
        )
    ) else (
        python main.py
    )
    exit /b 0

:: 显示帮助信息
:show_help
    echo %APP_NAME% 启动脚本 (Windows)
    echo.
    echo 用法: %~nx0 [选项]
    echo.
    echo 选项:
    echo   start     启动应用 (默认)
    echo   check     仅检查环境
    echo   install   仅安装依赖
    echo   help      显示此帮助信息
    echo.
    echo 示例:
    echo   %~nx0 start    # 启动应用
    echo   %~nx0 check    # 检查环境配置
    echo   %~nx0 install  # 安装依赖
    echo.
    pause
    exit /b 0

:: 主函数
:main
    if "%~1"=="" (set "COMMAND=start") else (set "COMMAND=%~1")
    
    if /i "!COMMAND!"=="start" (
        call :log_info "开始启动 %APP_NAME%"
        echo ========================================
        
        call :check_python_version
        if !errorlevel! neq 0 exit /b 1
        
        call :check_ollama
        if !errorlevel! neq 0 exit /b 1
        
        call :check_llama_model
        if !errorlevel! neq 0 exit /b 1
        
        call :install_dependencies
        if !errorlevel! neq 0 exit /b 1
        
        echo ========================================
        call :log_success "环境检查完成，启动应用..."
        echo.
        call :start_application
    ) else if /i "!COMMAND!"=="check" (
        call :log_info "开始环境检查"
        echo ========================================
        
        call :check_python_version
        if !errorlevel! neq 0 exit /b 1
        
        call :check_ollama
        if !errorlevel! neq 0 exit /b 1
        
        call :check_llama_model
        if !errorlevel! neq 0 exit /b 1
        
        echo ========================================
        call :log_success "所有环境检查通过！"
        pause
    ) else if /i "!COMMAND!"=="install" (
        call :log_info "开始安装依赖"
        call :install_dependencies
        if !errorlevel! neq 0 exit /b 1
        pause
    ) else if /i "!COMMAND!"=="help" (
        call :show_help
    ) else (
        call :log_error "未知命令: %~1"
        call :show_help
        exit /b 1
    )
    exit /b 0

:: 脚本入口
call :main %*
```