from fastapi import WebSocket
from typing import Dict, List, Set
import json

class ConnectionManager:
    def __init__(self):
        # Maps user_id -> set of active WebSockets (supports multiple devices/tabs per user)
        self.active_connections: Dict[int, Set[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)

    def disconnect(self, user_id: int, websocket: WebSocket):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: int):
        """Send message directly to a specific user's active connections."""
        if user_id in self.active_connections:
            disconnected_sockets = set()
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(json.dumps(message))
                except Exception:
                    disconnected_sockets.add(connection)
            
            # Clean up stale connections encountered during transmission
            for stale_socket in disconnected_sockets:
                self.disconnect(user_id, stale_socket)

    async def broadcast_to_conversation(self, message: dict, member_ids: List[int]):
        """Delivers real-time events to all active members of a conversation."""
        for member_id in member_ids:
            await self.send_personal_message(message, member_id)

manager = ConnectionManager()
