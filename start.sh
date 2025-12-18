#!/bin/bash

# Ollama 聊天机器人启动脚本
# 提供一键启动、环境检查和状态管理功能

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置
APP_NAME="Ollama 聊天机器人"
PYTHON_VERSION="3.10"
PORT=8000
HOST="0.0.0.0"

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查命令是否存在
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# 检查 Python 版本
check_python_version() {
    log_info "检查 Python 版本..."
    
    if ! command_exists python3; then
        log_error "未找到 Python 3，请先安装 Python $PYTHON_VERSION 或更高版本"
        exit 1
    fi
    
    local python_version=$(python3 --version 2>&1 | cut -d' ' -f2 | cut -d'.' -f1,2)
    local major=$(echo "$python_version" | cut -d'.' -f1)
    local minor=$(echo "$python_version" | cut -d'.' -f2)
    
    if [ "$major" -lt 3 ] || ([ "$major" -eq 3 ] && [ "$minor" -lt 10 ]); then
        log_error "Python 版本过低: $python_version，需要 $PYTHON_VERSION 或更高版本"
        exit 1
    fi
    
    log_success "Python 版本检查通过: $python_version"
}

# 检查 Ollama
check_ollama() {
    log_info "检查 Ollama 服务..."
    
    if ! command_exists ollama; then
        log_error "未找到 Ollama，请先安装 Ollama"
        log_info "安装方法: https://ollama.com/download"
        exit 1
    fi
    
    # 检查 Ollama 服务是否运行
    if ! curl -s http://localhost:11434 >/dev/null 2>&1; then
        log_warning "Ollama 服务未运行，正在启动..."
        
        # 尝试启动 Ollama 服务
        if [ "$(uname)" = "Darwin" ]; then
            # macOS
            open -a Ollama
        elif [ -f "/etc/os-release" ]; then
            # Linux
            if command_exists systemctl; then
                sudo systemctl start ollama
            elif command_exists service; then
                sudo service ollama start
            fi
        elif [ "$(uname -o)" = "Msys" ] || [ "$(uname -o)" = "Cygwin" ]; then
            # Windows
            start ollama
        fi
        
        # 等待服务启动
        log_info "等待 Ollama 服务启动..."
        sleep 5
        
        if ! curl -s http://localhost:11434 >/dev/null 2>&1; then
            log_error "无法启动 Ollama 服务，请手动启动 Ollama"
            exit 1
        fi
    fi
    
    log_success "Ollama 服务检查通过"
}

# 检查 Llama 3.1 模型
check_llama_model() {
    log_info "检查 Llama 3.1 模型..."
    
    if ! ollama list | grep -q "llama3.1:latest"; then
        log_warning "未找到 llama3.1:latest 模型，正在下载..."
        log_info "这可能需要几分钟时间，取决于您的网络速度"
        
        if ollama pull llama3.1:latest; then
            log_success "Llama 3.1 模型下载成功"
        else
            log_error "Llama 3.1 模型下载失败"
            exit 1
        fi
    else
        log_success "Llama 3.1 模型检查通过"
    fi
}

# 安装依赖
install_dependencies() {
    log_info "检查并安装依赖..."
    
    if [ -f "requirements.txt" ]; then
        log_info "使用 requirements.txt 安装依赖"
        pip3 install -q -r requirements.txt
    elif [ -f "pyproject.toml" ]; then
        log_info "使用 pyproject.toml 安装依赖"
        if command_exists poetry; then
            poetry install
        else
            log_warning "未找到 poetry，使用 pip 安装"
            pip3 install -q -e .
        fi
    else
        log_error "未找到依赖文件 (requirements.txt 或 pyproject.toml)"
        exit 1
    fi
    
    log_success "依赖安装完成"
}

# 启动应用
start_application() {
    log_info "启动 $APP_NAME..."
    log_info "应用将在 http://$HOST:$PORT 启动"
    log_info "按 Ctrl+C 停止应用"
    echo
    
    # 检查是否使用 uv 虚拟环境
    if [ -f ".venv/bin/activate" ]; then
        echo "${BLUE}[INFO]${NC} 使用 uv 虚拟环境启动应用"
        source .venv/bin/activate
        python3 main.py
    # 检查是否使用 poetry
    elif [ -f "pyproject.toml" ] && command_exists poetry; then
        poetry run python3 main.py
    else
        python3 main.py
    fi
}

# 显示帮助信息
show_help() {
    echo "$APP_NAME 启动脚本"
    echo
    echo "用法: $0 [选项]"
    echo
    echo "选项:"
    echo "  start     启动应用 (默认)"
    echo "  check     仅检查环境"
    echo "  install   仅安装依赖"
    echo "  help      显示此帮助信息"
    echo
    echo "示例:"
    echo "  $0 start    # 启动应用"
    echo "  $0 check    # 检查环境配置"
    echo "  $0 install  # 安装依赖"
}

# 主函数
main() {
    case "${1:-start}" in
        start)
            log_info "开始启动 $APP_NAME"
            echo "========================================"
            
            check_python_version
            check_ollama
            check_llama_model
            install_dependencies
            
            echo "========================================"
            log_success "环境检查完成，启动应用..."
            echo
            start_application
            ;;
        
        check)
            log_info "开始环境检查"
            echo "========================================"
            
            check_python_version
            check_ollama
            check_llama_model
            
            echo "========================================"
            log_success "所有环境检查通过！"
            ;;
        
        install)
            log_info "开始安装依赖"
            install_dependencies
            ;;
        
        help)
            show_help
            ;;
        
        *)
            log_error "未知命令: $1"
            show_help
            exit 1
            ;;
    esac
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi
