import os
import json
import httpx
import asyncio
from datetime import datetime
from typing import Dict, List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from fastapi.requests import Request

app = FastAPI(title="Ollama Chat Bot", version="0.1.0")

templates = Jinja2Templates(directory="app/templates")

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
MODEL_NAME = os.getenv("MODEL_NAME", "llama3.1:latest")

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

manager = ConnectionManager()

@app.get("/", response_class=HTMLResponse)
async def get(request: Request):
    return templates.TemplateResponse("chat.html", {"request": request})

@app.get("/health")
async def health_check():
    """Health check endpoint to verify service status"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            return {"status": "healthy", "ollama_available": True}
    except Exception as e:
        return {"status": "healthy", "ollama_available": False, "error": str(e)}

@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            user_message = message_data.get("message", "")
            
            if not user_message.strip():
                await manager.send_personal_message(
                    json.dumps({"error": "Message cannot be empty"}),
                    websocket
                )
                continue

            # Send typing indicator
            await manager.send_personal_message(
                json.dumps({"type": "typing", "status": True}),
                websocket
            )

            try:
                # Stream response from Ollama
                async with httpx.AsyncClient(timeout=30.0) as client:
                    response = await client.post(
                        f"{OLLAMA_BASE_URL}/api/generate",
                        json={
                            "model": MODEL_NAME,
                            "prompt": user_message,
                            "stream": True
                        },
                        timeout=None
                    )
                    response.raise_for_status()

                    # Send typing indicator off
                    await manager.send_personal_message(
                        json.dumps({"type": "typing", "status": False}),
                        websocket
                    )

                    # Process streaming response
                    full_response = ""
                    async for line in response.aiter_lines():
                        if line.strip():
                            try:
                                chunk = json.loads(line)
                                if "response" in chunk:
                                    full_response += chunk["response"]
                                    # Send partial response
                                    await manager.send_personal_message(
                                        json.dumps({
                                            "type": "partial_response",
                                            "content": full_response
                                        }),
                                        websocket
                                    )
                                if chunk.get("done", False):
                                    break
                            except json.JSONDecodeError:
                                continue

                    # Send final response
                    await manager.send_personal_message(
                        json.dumps({
                            "type": "final_response",
                            "content": full_response,
                            "timestamp": datetime.now().isoformat()
                        }),
                        websocket
                    )

            except httpx.RequestError as e:
                await manager.send_personal_message(
                    json.dumps({
                        "type": "typing", 
                        "status": False
                    }),
                    websocket
                )
                await manager.send_personal_message(
                    json.dumps({"error": f"Connection error: {str(e)}"}),
                    websocket
                )
            except Exception as e:
                await manager.send_personal_message(
                    json.dumps({
                        "type": "typing", 
                        "status": False
                    }),
                    websocket
                )
                await manager.send_personal_message(
                    json.dumps({"error": f"An error occurred: {str(e)}"}),
                    websocket
                )

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        manager.disconnect(websocket)
        await manager.send_personal_message(
            json.dumps({"error": f"Unexpected error: {str(e)}"}),
            websocket
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
