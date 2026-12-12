from collections import defaultdict
from typing import Optional
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.models import Participant

router = APIRouter(tags=["websocket"])


class RoomManager:
    """Manages active WebSocket connections and chat history grouped by meeting_code."""

    def __init__(self):
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self.chat_history: dict[str, list[dict]] = defaultdict(list)

    async def connect(self, code: str, websocket: WebSocket):
        await websocket.accept()
        self.rooms[code].add(websocket)
        for msg in self.chat_history.get(code, []):
            try:
                await websocket.send_json(msg)
            except Exception:
                break

    def disconnect(self, code: str, websocket: WebSocket):
        if code in self.rooms:
            self.rooms[code].discard(websocket)
            if not self.rooms[code]:
                del self.rooms[code]
                self.chat_history.pop(code, None)

    def record_chat(self, code: str, message: dict):
        history = self.chat_history[code]
        history.append(message)
        if len(history) > 50:
            del history[:-50]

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
async def meeting_websocket(
    websocket: WebSocket,
    code: str,
    participant_id: Optional[int] = Query(default=None),
):
    """Real-time room channel for chat, WebRTC signaling, waiting room, and disconnect cleanup."""
    await manager.connect(code, websocket)
    tracked_participant_id = participant_id
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "register-participant" and data.get("participantId"):
                tracked_participant_id = int(data["participantId"])
                continue
            if data.get("type") == "chat" and data.get("sender") and data.get("text"):
                manager.record_chat(code, data)
            await manager.broadcast(code, data)
    except WebSocketDisconnect:
        manager.disconnect(code, websocket)
        if tracked_participant_id is not None:
            db = SessionLocal()
            try:
                p = db.query(Participant).filter(Participant.id == tracked_participant_id).first()
                if p and p.role != "host":
                    db.delete(p)
                    db.commit()
            finally:
                db.close()
        await manager.broadcast(code, {"type": "participant-removed"})
