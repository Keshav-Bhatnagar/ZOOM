from collections import defaultdict
from hmac import compare_digest
from time import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.models import AccountSession, Meeting, MeetingHostToken, Participant, User
from app.routers.auth import token_hash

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
):
    """Real-time room channel for chat, WebRTC signaling, waiting room, and disconnect cleanup."""
    await manager.connect(code, websocket)
    tracked_participant_id = None
    host_token = ""
    host_capability = ""
    try:
        while True:
            data = await websocket.receive_json()
            if not isinstance(data, dict):
                continue
            kind = data.get("type")
            if kind == "register-participant":
                participant_id = data.get("participantId")
                if type(participant_id) is not int or tracked_participant_id not in (None, participant_id):
                    continue
                with SessionLocal() as db:
                    participant = db.get(Participant, participant_id)
                    if participant and participant.meeting.meeting_code == code and participant.left_at is None:
                        token = data.get("accountToken")
                        token = token if isinstance(token, str) and len(token) <= 128 else ""
                        secret = data.get("hostToken")
                        secret = secret if isinstance(secret, str) and len(secret) <= 128 else ""
                        if participant.role != "host" or owns_room(db, participant.meeting, token, secret):
                            tracked_participant_id = participant_id
                            host_token = token if participant.role == "host" else ""
                            host_capability = secret if participant.role == "host" else ""
                continue
            if kind in {
                "host-settings",
                "meeting-ended",
                "mute-all",
                "participant-admitted",
                "participant-removed",
                "ask-all-unmute",
            }:
                with SessionLocal() as db:
                    host = db.get(Participant, tracked_participant_id) if tracked_participant_id else None
                    if not host or host.role != "host" or not owns_room(db, host.meeting, host_token, host_capability):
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


def owns_room(db, meeting: Meeting, token: str, host_capability: str = "") -> bool:
    if token:
        session = db.get(AccountSession, token_hash(token))
        return bool(session and session.expires_at > int(time()) and session.user_id == meeting.host_id)
    demo = db.query(User).order_by(User.id).first()
    if not demo or demo.id != meeting.host_id or not host_capability:
        return False
    record = db.get(MeetingHostToken, meeting.id)
    return bool(record and compare_digest(token_hash(host_capability), record.token_hash))
