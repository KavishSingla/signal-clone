from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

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
    
    # Receipts tracking status for the UI
    status: str = "sent" # sent, delivered, read

    class Config:
        from_attributes = True

# WebSocket message container schema
class WSMessagePayload(BaseModel):
    event: str  # "message", "typing", "receipt"
    conversation_id: int
    content: Optional[str] = None
    msg_type: Optional[str] = "text"
    reply_to_id: Optional[int] = None
    is_typing: Optional[bool] = None
    status: Optional[str] = None  # For receipt: "delivered", "read"
    message_id: Optional[int] = None  # For identifying the receipt targets
