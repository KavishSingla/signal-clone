from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ReactionResponseSchema(BaseModel):
    id: int
    message_id: int
    user_id: int
    emoji: str

    class Config:
        from_attributes = True

# Lightweight preview schema for replied-to messages
class MessageReplyPreview(BaseModel):
    id: int
    sender_id: int
    content: str
    msg_type: str

    class Config:
        from_attributes = True

# Request schema to load chat history
class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    msg_type: str
    attachment_url: Optional[str] = None
    reply_to_id: Optional[int] = None
    is_disappearing: bool
    disappearing_timer: int
    created_at: datetime
    status: str = "sent"
    reactions: Optional[List[ReactionResponseSchema]] = None
    # Add nested quoted message details
    replied_to: Optional[MessageReplyPreview] = None

    class Config:
        from_attributes = True

# WebSocket message container schema
class WSMessagePayload(BaseModel):
    event: str  # "message", "typing", "receipt", "reaction"
    conversation_id: int
    content: Optional[str] = None
    msg_type: Optional[str] = "text"
    reply_to_id: Optional[int] = None # <-- Capture replies over WebSocket
    is_typing: Optional[bool] = None
    status: Optional[str] = None
    message_id: Optional[int] = None
