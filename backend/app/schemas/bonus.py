from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# Schema for message reactions
class ReactionRequest(BaseModel):
    emoji: str = Field(..., description="Emoji string to append, e.g. '👍', '❤️'")

class ReactionResponse(BaseModel):
    id: int
    message_id: int
    user_id: int
    emoji: str
    created_at: datetime

    class Config:
        from_attributes = True

# Schema for configuring disappearing messages
class DisappearingTimerUpdate(BaseModel):
    timer_seconds: int = Field(..., description="Timer value in seconds. 0 represents turning it OFF.")

# Schema for file upload response
class AttachmentResponse(BaseModel):
    filename: str
    content_type: str
    url: str
