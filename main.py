#!/usr/bin/env python3
"""
基于Ollama的可视化聊天机器人网页应用
后端FastAPI服务
"""

import asyncio
import json
import logging
import re
from datetime import datetime
from typing import Dict, List, Optional

import httpx
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 创建FastAPI应用
app = FastAPI(title="Ollama Chat Bot", description="基于Ollama的可视化聊天机器人网页应用")

# 配置模板和静态文件
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Ollama配置
OLLAMA_BASE_URL = "http://localhost:11434"
DEFAULT_MODEL = "llama3.1:latest"

# WebSocket连接管理器
class ConnectionManager:
    """管理WebSocket连接的类"""
    
    def __init__(self):
        self.active_connections: List[WebSocket] = []
    
    async def connect(self, websocket: WebSocket):
        """建立新连接"""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"新连接建立，当前连接数: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """断开连接"""
        self.active_connections.remove(websocket)
        logger.info(f"连接断开，当前连接数: {len(self.active_connections)}")
    
    async def send_personal_message(self, message: Dict, websocket: WebSocket):
        """向特定连接发送消息"""
        await websocket.send_json(message)

# 创建连接管理器实例
manager = ConnectionManager()

# 输入验证函数
def validate_input(text: str) -> tuple[bool, str]:
    """
    验证用户输入的合法性
    
    Args:
        text: 用户输入的文本
        
    Returns:
        (是否合法, 错误信息或空字符串)
    """
    if not text or text.strip() == "":
        return False, "输入不能为空"
    
    # 检查文本长度
    if len(text) > 2000:
        return False, "输入文本过长，请控制在2000字符以内"
    
    # 检查是否包含恶意内容（简单的XSS防护）
    malicious_patterns = [
        r'<script[^>]*?>.*?</script>',
        r'on\w+\s*=.*?',
        r'javascript:',
        r'vbscript:',
        r'data:text/html',
    ]
    
    for pattern in malicious_patterns:
        if re.search(pattern, text, re.IGNORECASE):
            return False, "输入包含不安全的内容，请重新输入"
    
    return True, ""

# Ollama API客户端
class OllamaClient:
    """Ollama API客户端"""
    
    def __init__(self, base_url: str = OLLAMA_BASE_URL):
        self.base_url = base_url
        self.client = httpx.AsyncClient(timeout=60.0)
    
    async def generate_response(self, prompt: str, model: str = DEFAULT_MODEL) -> str:
        """
        生成AI响应
        
        Args:
            prompt: 用户输入的提示
            model: 使用的模型名称
            
        Returns:
            AI生成的响应
        """
        try:
            response = await self.client.post(
                f"{self.base_url}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": False
                }
            )
            
            response.raise_for_status()
            data = response.json()
            return data.get("response", "抱歉，我暂时无法回答您的问题。")
            
        except httpx.HTTPStatusError as e:
            logger.error(f"Ollama API请求失败: {e}")
            return f"抱歉，请求失败: {e.response.status_code}"
        except httpx.RequestError as e:
            logger.error(f"Ollama连接失败: {e}")
            return "抱歉，无法连接到Ollama服务。请确保Ollama已安装并正在运行。"
        except Exception as e:
            logger.error(f"Ollama API调用异常: {e}")
            return f"抱歉，发生了意外错误: {str(e)}"
    
    async def generate_stream(self, prompt: str, model: str = DEFAULT_MODEL):
        """
        流式生成AI响应
        
        Args:
            prompt: 用户输入的提示
            model: 使用的模型名称
            
        Yields:
            流式响应的每个部分
        """
        try:
            async with self.client.stream(
                "POST",
                f"{self.base_url}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": True
                }
            ) as response:
                response.raise_for_status()
                
                async for line in response.aiter_lines():
                    if line:
                        try:
                            data = json.loads(line)
                            if "response" in data:
                                yield data["response"]
                            if data.get("done", False):
                                break
                        except json.JSONDecodeError:
                            continue
            
        except httpx.HTTPStatusError as e:
            logger.error(f"Ollama流式请求失败: {e}")
            yield f"抱歉，请求失败: {e.response.status_code}"
        except httpx.RequestError as e:
            logger.error(f"Ollama流式连接失败: {e}")
            yield "抱歉，无法连接到Ollama服务。请确保Ollama已安装并正在运行。"
        except Exception as e:
            logger.error(f"Ollama流式调用异常: {e}")
            yield f"抱歉，发生了意外错误: {str(e)}"

# 创建Ollama客户端实例
ollama_client = OllamaClient()

# 路由定义
@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    """首页路由"""
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/api/chat")
async def chat_api(request: Request):
    """
    聊天API端点
    
    接收用户消息并返回AI响应
    """
    try:
        data = await request.json()
        user_message = data.get("message", "")
        model = data.get("model", DEFAULT_MODEL)
        
        # 验证输入
        is_valid, error_msg = validate_input(user_message)
        if not is_valid:
            return {
                "success": False,
                "error": error_msg,
                "timestamp": datetime.now().isoformat()
            }
        
        # 生成响应
        ai_response = await ollama_client.generate_response(user_message, model)
        
        return {
            "success": True,
            "message": ai_response,
            "timestamp": datetime.now().isoformat()
        }
        
    except json.JSONDecodeError:
        return {
            "success": False,
            "error": "无效的JSON格式",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"聊天API异常: {e}")
        return {
            "success": False,
            "error": f"服务器内部错误: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    """
    WebSocket聊天端点
    
    支持实时聊天和流式响应
    """
    await manager.connect(websocket)
    
    try:
        while True:
            # 接收客户端消息
            data = await websocket.receive_json()
            user_message = data.get("message", "")
            model = data.get("model", DEFAULT_MODEL)
            message_id = data.get("id", "")
            
            logger.info(f"收到消息 (ID: {message_id}): {user_message[:100]}...")
            
            # 验证输入
            is_valid, error_msg = validate_input(user_message)
            if not is_valid:
                await manager.send_personal_message({
                    "type": "error",
                    "id": message_id,
                    "error": error_msg,
                    "timestamp": datetime.now().isoformat()
                }, websocket)
                continue
            
            # 发送"正在输入"状态
            await manager.send_personal_message({
                "type": "typing",
                "id": message_id,
                "timestamp": datetime.now().isoformat()
            }, websocket)
            
            # 生成流式响应
            full_response = ""
            async for chunk in ollama_client.generate_stream(user_message, model):
                full_response += chunk
                await manager.send_personal_message({
                    "type": "stream",
                    "id": message_id,
                    "content": full_response,
                    "timestamp": datetime.now().isoformat()
                }, websocket)
            
            # 发送完整响应
            await manager.send_personal_message({
                "type": "complete",
                "id": message_id,
                "content": full_response,
                "timestamp": datetime.now().isoformat()
            }, websocket)
            
            logger.info(f"消息处理完成 (ID: {message_id})")
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("WebSocket连接断开")
    except Exception as e:
        logger.error(f"WebSocket异常: {e}")
        await manager.send_personal_message({
            "type": "error",
            "error": f"服务器内部错误: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }, websocket)
        manager.disconnect(websocket)

@app.get("/api/models")
async def get_models():
    """
    获取可用的模型列表
    """
    try:
        response = await httpx.get(f"{OLLAMA_BASE_URL}/api/tags")
        response.raise_for_status()
        data = response.json()
        
        models = [{
            "name": model["name"],
            "size": model["size"],
            "modified_at": model["modified_at"]
        } for model in data.get("models", [])]
        
        return {
            "success": True,
            "models": models,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"获取模型列表失败: {e}")
        return {
            "success": False,
            "error": f"获取模型列表失败: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

def run_server():
    """
    启动服务器
    """
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )

if __name__ == "__main__":
    run_server()
