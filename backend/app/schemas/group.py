from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.schemas.user import UserResponse

class GroupCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    avatar_url: Optional[str] = None
    initial_member_ids: List[int] = Field(default=[], description="List of user IDs to add immediately")

class MemberAddRequest(BaseModel):
    user_id: int

class MemberRemoveRequest(BaseModel):
    user_id: int

class GroupMemberResponse(BaseModel):
    id: int
    user_id: int
    role: str  # "admin", "member"
    joined_at: datetime
    user: UserResponse

    class Config:
        from_attributes = True
