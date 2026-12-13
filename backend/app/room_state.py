from collections import defaultdict
from time import monotonic
from fastapi import WebSocket


class RoomManager:
    """Manages active WebSocket connections, host presence, and chat history per meeting."""

    def __init__(self):
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self.active_hosts: dict[str, set[WebSocket]] = defaultdict(set)
        self.pending_claims: dict[str, float] = {}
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
        if code in self.active_hosts:
            self.active_hosts[code].discard(websocket)
            if not self.active_hosts[code]:
                del self.active_hosts[code]
        if code in self.rooms:
            self.rooms[code].discard(websocket)
            if not self.rooms[code]:
                del self.rooms[code]
                self.chat_history.pop(code, None)

    def mark_host_claimed(self, code: str, ttl_seconds: float = 15.0):
        self.pending_claims[code] = monotonic() + ttl_seconds

    def register_host_socket(self, code: str, websocket: WebSocket):
        self.active_hosts[code].add(websocket)
        self.pending_claims.pop(code, None)

    def clear_host_claim(self, code: str):
        self.pending_claims.pop(code, None)

    def is_host_active(self, code: str) -> bool:
        if self.active_hosts.get(code):
            return True
        deadline = self.pending_claims.get(code)
        if deadline is not None:
            if monotonic() < deadline:
                return True
            self.pending_claims.pop(code, None)
        return False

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
