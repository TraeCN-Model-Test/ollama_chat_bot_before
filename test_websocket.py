import websockets
import asyncio

async def test_websocket():
    try:
        async with websockets.connect('ws://localhost:8002/ws/chat') as ws:
            print('WebSocket connected successfully!')
            
            # Send a test message
            test_message = '{"message": "hello"}'
            await ws.send(test_message)
            print(f'Sent message: {test_message}')
            
            # Wait for response
            response = await ws.recv()
            print(f'Received response: {response}')
            
    except Exception as e:
        print(f'WebSocket connection error: {e}')

if __name__ == '__main__':
    asyncio.run(test_websocket())