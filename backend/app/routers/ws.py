from hmac import compare_digest
from time import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.models import AccountSession, Meeting, MeetingHostToken, Participant, User
from app.room_state import manager
from app.routers.auth import token_hash

router = APIRouter(tags=["websocket"])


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
                            if participant.role == "host":
                                host_token = token
                                host_capability = secret
                                manager.register_host_socket(code, websocket)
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
