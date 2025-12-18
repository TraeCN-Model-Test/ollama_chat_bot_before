# Ollama Chat Bot

一个基于Ollama的可视化聊天机器人网页应用，使用FastAPI、WebSocket和Jinja2构建。

## 功能特性

### 🎯 核心功能
- **实时聊天**: 使用WebSocket实现实时双向通信
- **流式响应**: 支持Ollama模型的流式输出展示
- **聊天历史**: 自动保存聊天记录到浏览器localStorage
- **响应式设计**: 适配桌面、平板和手机等多种设备

### 🎨 用户体验
- **友好界面**: 现代化的聊天界面设计
- **输入优化**: 支持Enter键发送消息，Shift+Enter换行
- **状态指示**: 显示机器人正在输入状态
- **时间戳**: 每条消息都带有发送/接收时间
- **错误处理**: 完善的错误提示和处理机制

### 🔒 安全性
- **输入验证**: 防止空消息和恶意内容
- **XSS防护**: 对用户输入进行HTML转义
- **错误隔离**: 避免单个错误影响整个应用

## 技术栈

### 后端
- **FastAPI**: 现代、快速的Web框架
- **WebSocket**: 实现实时通信
- **HTTPX**: 异步HTTP客户端，用于与Ollama API通信
- **Jinja2**: 模板引擎，用于渲染HTML页面

### 前端
- **HTML5**: 页面结构
- **Tailwind CSS**: 现代化CSS框架，实现响应式设计
- **Font Awesome**: 图标库
- **JavaScript**: 实现交互逻辑和WebSocket通信

## 安装与运行

### 1. 环境要求
- Python 3.9+ 
- Ollama服务已安装并运行（默认端口11434）

### 2. 安装依赖

使用uv（推荐）:
```bash
# 安装项目依赖
uv sync
```

或使用pip:
```bash
pip install -r requirements.txt
```

### 3. 启动应用

#### 方式一：使用启动脚本
```bash
python start.py
```

#### 方式二：直接运行
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### 方式三：使用uv
```bash
uv run python start.py
```

#### 方式四：使用项目脚本
```bash
uv run start
```

### 4. 访问应用

打开浏览器访问: `http://localhost:8000`

## 项目结构

```
ollama-chat-bot/
├── app/                 # 主应用目录
│   ├── main.py         # FastAPI应用入口
│   ├── templates/      # Jinja2模板目录
│   │   └── chat.html  # 聊天界面模板
│   └── static/         # 静态资源目录（预留）
├── start.py            # 启动脚本
├── pyproject.toml      # Poetry项目配置
├── requirements.txt     # pip依赖列表
└── README.md           # 项目说明文档
```

## 配置说明

### 环境变量

| 变量名          | 描述                          | 默认值                  |
|----------------|-------------------------------|-------------------------|
| OLLAMA_BASE_URL | Ollama服务地址                | http://localhost:11434 |
| MODEL_NAME     | 使用的Ollama模型              | llama3.1:latest        |
| HOST           | 应用监听地址                  | 0.0.0.0                |
| PORT           | 应用监听端口                  | 8000                    |
| RELOAD         | 开发模式自动重载              | False                   |

### 示例

```bash
# 设置使用不同的模型
export MODEL_NAME="mistral:latest"

# 设置Ollama服务地址
export OLLAMA_BASE_URL="http://192.168.1.100:11434"

# 启动应用
python start.py
```

## API文档

### 健康检查
```
GET /health
```

返回应用和Ollama服务的健康状态。

### WebSocket聊天
```
WS /ws/chat
```

用于实时聊天通信的WebSocket端点。

## 使用说明

### 基本操作
1. 在消息输入框中输入您的问题或消息
2. 点击「发送」按钮或按Enter键发送消息
3. 等待机器人响应（会显示「正在输入」状态）
4. 查看机器人的回复

### 聊天历史
- 聊天记录会自动保存到浏览器的localStorage中
- 刷新或重新打开页面时，聊天历史会自动恢复

### 快捷键
- **Enter**: 发送消息
- **Shift+Enter**: 在消息中换行

## 开发指南

### 项目结构说明
- `app/main.py`: 包含FastAPI应用实例、路由定义和WebSocket处理
- `app/templates/chat.html`: 前端聊天界面模板
- `start.py`: 应用启动脚本，提供便捷的启动方式

### 主要功能模块
1. **WebSocket连接管理**: 处理客户端连接、消息发送和接收
2. **Ollama API集成**: 与本地Ollama服务通信，获取模型响应
3. **流式响应处理**: 实时处理和展示模型的流式输出
4. **聊天历史管理**: 本地存储和恢复聊天记录
5. **错误处理**: 完善的异常处理和错误提示

### 自定义配置

#### 修改模型
在`app/main.py`中修改`MODEL_NAME`变量，或通过环境变量设置。

#### 修改Ollama服务地址
在`app/main.py`中修改`OLLAMA_BASE_URL`变量，或通过环境变量设置。

#### 自定义样式
在`app/templates/chat.html`中修改CSS样式，或添加自定义样式文件到`app/static/`目录。

## 部署

### 生产环境部署

#### 使用Gunicorn
```bash
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:8000
```

#### 使用Docker

创建`Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY pyproject.toml poetry.lock* /app/

RUN pip install poetry && poetry config virtualenvs.create false && poetry install --no-dev

COPY . /app

EXPOSE 8000

CMD ["python", "start.py"]
```

构建和运行Docker容器:
```bash
docker build -t ollama-chat-bot .
docker run -p 8000:8000 ollama-chat-bot
```

### 反向代理

使用Nginx作为反向代理:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 故障排除

### 常见问题

1. **Ollama服务连接失败**
   - 确保Ollama服务已启动并运行在默认端口11434
   - 检查OLLAMA_BASE_URL配置是否正确
   - 验证Ollama服务是否正常工作：`curl http://localhost:11434/api/tags`

2. **WebSocket连接失败**
   - 确保应用已正确启动
   - 检查浏览器控制台是否有错误信息
   - 验证WebSocket端点是否可访问

3. **聊天历史不保存**
   - 检查浏览器是否支持localStorage
   - 验证浏览器是否允许网站使用localStorage
   - 清除浏览器缓存后重试

4. **模型响应缓慢**
   - 检查Ollama服务的性能和资源使用情况
   - 尝试使用较小的模型
   - 优化网络连接

### 日志查看

应用日志默认输出到控制台，您可以通过以下方式查看详细日志:

```bash
# 启动应用时指定日志级别
uvicorn app.main:app --host 0.0.0.0 --port 8000 --log-level debug
```

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 联系方式

如有问题或建议，请通过以下方式联系:
- 提交Issue到项目仓库
- 发送邮件到开发者邮箱
