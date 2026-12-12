from collections import defaultdict
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["websocket"])


class RoomManager:
    """Manages active WebSocket connections grouped by meeting_code."""

    def __init__(self):
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, code: str, websocket: WebSocket):
        await websocket.accept()
        self.rooms[code].add(websocket)

    def disconnect(self, code: str, websocket: WebSocket):
        if code in self.rooms:
            self.rooms[code].discard(websocket)
            if not self.rooms[code]:
                del self.rooms[code]

    async def broadcast(self, code: str, message: dict):
        if code not in self.rooms:
            return
        for ws in list(self.rooms[code]):
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(code, ws)


manager = RoomManager()


@router.websocket("/ws/meetings/{code}")
async def meeting_websocket(websocket: WebSocket, code: str):
    """Real-time room channel for chat, waiting room admits, and host controls."""
    await manager.connect(code, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            await manager.broadcast(code, data)
    except WebSocketDisconnect:
        manager.disconnect(code, websocket)
