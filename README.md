# Ollama 聊天机器人

基于 Ollama 和 Llama 3.1 的可视化聊天机器人网页应用，提供实时对话、流式响应和本地存储功能。

## 🚀 项目特性

### 核心功能
- ✅ **实时聊天**：基于 WebSocket 的实时通信
- ✅ **流式响应**：AI 响应逐字显示，提升用户体验
- ✅ **本地存储**：聊天历史保存在浏览器 localStorage 中
- ✅ **响应式设计**：完美适配桌面、平板和手机
- ✅ **智能交互**：支持 Enter 键发送、Shift+Enter 换行
- ✅ **状态指示**：实时显示连接状态和打字状态
- ✅ **快捷问题**：提供常用问题快捷按钮
- ✅ **输入验证**：防止恶意内容和过长输入

### 技术架构
- **后端**：FastAPI + Python 3.10+
- **前端**：HTML5 + Tailwind CSS + JavaScript (ES6+)
- **模板引擎**：Jinja2
- **通信**：WebSocket + RESTful API
- **AI 引擎**：Ollama + Llama 3.1:latest

## 📋 系统要求

- **Python**：3.10 或更高版本
- **Ollama**：已安装并运行
- **Llama 3.1 模型**：已通过 Ollama 下载
- **现代浏览器**：Chrome、Firefox、Safari、Edge

## 🛠️ 安装步骤

### 1. 安装 Ollama

#### macOS
```bash
brew install ollama
```

#### Linux
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

#### Windows
下载安装包：[ollama.com/download](https://ollama.com/download)

### 2. 下载 Llama 3.1 模型

```bash
ollama pull llama3.1:latest
```

### 3. 克隆项目

```bash
# 进入项目目录
cd ollama_chat_bot_10
```

### 4. 安装 Python 依赖

#### 使用 pip
```bash
pip install -r requirements.txt
```

#### 使用 poetry
```bash
poetry install
```

## 🚀 启动应用

### 方法一：直接运行

```bash
python main.py
```

### 方法二：使用 poetry

```bash
poetry run start
```

### 方法三：使用 uvicorn

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 访问应用

启动后，在浏览器中访问：

```
http://localhost:8000
```

## 📱 使用说明

### 基本操作
1. **发送消息**：在输入框中输入消息，点击「发送」按钮或按 Enter 键
2. **换行输入**：按 Shift+Enter 可以在输入框中换行
3. **快捷问题**：点击底部的快捷问题按钮快速发起对话
4. **清空历史**：点击「清空历史」按钮删除所有聊天记录

### 界面功能
- **状态指示器**：显示服务连接状态（绿色=正常，黄色=重连中，红色=错误）
- **打字动画**：AI 回复时显示打字指示器
- **时间戳**：每条消息显示发送/接收时间
- **消息气泡**：区分用户消息（蓝色）和 AI 消息（白色）
- **字符计数**：实时显示输入字符数量

### 聊天历史
- 聊天记录自动保存到浏览器 localStorage
- 刷新页面后聊天历史会自动恢复
- 支持最多保存 100 条历史消息
- 可以随时清空所有历史记录

## 🔧 配置选项

### 修改 Ollama 地址

在 `main.py` 中修改：

```python
OLLAMA_BASE_URL = "http://localhost:11434"  # Ollama 服务地址
DEFAULT_MODEL = "llama3.1:latest"         # 默认使用的模型
```

### 修改服务端口

在 `main.py` 的 `run_server()` 函数中修改：

```python
uvicorn.run(
    "main:app",
    host="0.0.0.0",
    port=8000,  # 修改端口号
    reload=True,
    log_level="info"
)
```

## 📁 项目结构

```
ollama_chat_bot_10/
├── main.py                 # 主应用文件（FastAPI 后端）
├── pyproject.toml         # 项目配置和依赖
├── README.md              # 项目文档
├── templates/             # HTML 模板目录
│   └── index.html         # 主页面模板
└── static/                # 静态资源目录
    ├── css/              # 样式文件（可扩展）
    └── js/               # JavaScript 文件
        └── chat.js       # 前端聊天逻辑
```

## 🔍 API 接口

### RESTful API

#### 聊天接口
- **端点**：`POST /api/chat`
- **描述**：发送消息并获取 AI 响应
- **请求体**：
  ```json
  {
    "message": "用户消息内容",
    "model": "llama3.1:latest"
  }
  ```
- **响应**：
  ```json
  {
    "success": true,
    "message": "AI 响应内容",
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
  ```

#### 模型列表接口
- **端点**：`GET /api/models`
- **描述**：获取可用的 Ollama 模型列表
- **响应**：
  ```json
  {
    "success": true,
    "models": [
      {
        "name": "llama3.1:latest",
        "size": "4.7 GB",
        "modified_at": "2024-01-01T12:00:00.000Z"
      }
    ],
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
  ```

### WebSocket 接口

#### 聊天端点
- **端点**：`/ws/chat`
- **描述**：实时聊天和流式响应
- **消息类型**：
  - `typing`：AI 正在输入
  - `stream`：流式响应内容
  - `complete`：响应完成
  - `error`：错误信息

## 🛡️ 安全特性

### 输入验证
- **内容过滤**：防止 XSS 攻击和恶意脚本
- **长度限制**：每条消息最多 2000 字符
- **格式检查**：验证 JSON 格式和内容安全性

### 错误处理
- **连接错误**：自动重连机制
- **API 错误**：友好的错误提示
- **异常捕获**：全面的异常处理

### 隐私保护
- **本地存储**：聊天数据仅存储在用户本地浏览器
- **无服务器存储**：服务器不保存任何聊天记录
- **数据隔离**：每个用户的数据完全隔离

## 🚀 部署建议

### 开发环境
```bash
# 开发模式，支持热重载
python main.py
```

### 生产环境
```bash
# 使用 Gunicorn 部署
pip install gunicorn
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Docker 部署

创建 `Dockerfile`：
```dockerfile
FROM python:3.10-slim

WORKDIR /app
COPY . /app
RUN pip install --no-cache-dir -r requirements.txt

EXPOSE 8000
CMD ["python", "main.py"]
```

构建和运行：
```bash
docker build -t ollama-chat-bot .
docker run -p 8000:8000 --network host ollama-chat-bot
```

## 🐛 常见问题

### 1. 无法连接到 Ollama 服务
- 确保 Ollama 已安装并正在运行
- 检查 Ollama 服务地址是否正确
- 确认 Llama 3.1 模型已下载

### 2. 页面无法加载
- 检查 Python 依赖是否安装正确
- 确认端口 8000 未被占用
- 查看终端输出的错误信息

### 3. 消息发送失败
- 检查网络连接
- 确认 Ollama 服务正常运行
- 查看浏览器控制台的错误信息

### 4. 聊天历史丢失
- 聊天历史存储在浏览器 localStorage 中
- 清除浏览器缓存或切换浏览器会导致历史丢失
- 可以通过清空历史按钮手动删除

## 📈 性能优化

### 前端优化
- **流式响应**：逐字显示减少等待时间
- **懒加载**：优化资源加载
- **防抖节流**：优化输入处理

### 后端优化
- **异步处理**：使用 async/await 提高并发
- **连接池**：复用 HTTP 连接
- **超时控制**：防止长时间等待

### 网络优化
- **WebSocket**：减少 HTTP 请求开销
- **压缩传输**：优化数据传输
- **错误重试**：提高可靠性

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 📞 支持

如果您有任何问题或建议，请通过以下方式联系：

- 提交 Issue
- 发送邮件
- 加入讨论组

---

**享受与 AI 聊天的乐趣！** 🎉
