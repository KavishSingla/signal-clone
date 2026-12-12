from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.schemas.user import UserResponse

class ContactAddRequest(BaseModel):
    contact_username_or_phone: str

# Message Preview response schema for sidebar list
class MessagePreview(BaseModel):
    id: int
    sender_id: int
    content: str
    msg_type: str
    created_at: datetime

    class Config:
        from_attributes = True

# Conversation detail list schema
class ConversationResponse(BaseModel):
    id: int
    name: Optional[str] = None
    is_group: bool
    avatar_url: Optional[str] = None
    disappearing_timer: int
    updated_at: datetime
    
    # Metadata computed on-the-fly for the logged-in user
    unread_count: int
    last_message: Optional[MessagePreview] = None
    other_member: Optional[UserResponse] = None  # Relevant for 1-to-1 chats to display contact profile info

    class Config:
        from_attributes = True

# Conversational initialization request
class ConversationCreateRequest(BaseModel):
    recipient_id: int
