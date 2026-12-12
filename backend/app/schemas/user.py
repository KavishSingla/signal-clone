from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

# Schema for registration input
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    phone: str = Field(..., description="Phone number format e.g., +1234567890")
    password: str = Field(..., min_length=6)
    display_name: str = Field(..., min_length=1)
    avatar_url: Optional[str] = None

# Schema for mock OTP validation
class OTPVerify(BaseModel):
    phone: str
    otp: str = Field(..., description="Mock OTP is fixed to '123456'")

# Schema for login input
class UserLogin(BaseModel):
    phone_or_username: str
    password: str

# Schema for token payload responses
class Token(BaseModel):
    access_token: str
    token_type: str

# Output schemas to safely return user details without password hashes
class UserResponse(BaseModel):
    id: int
    username: str
    phone: str
    display_name: str
    avatar_url: Optional[str] = None
    status: str
    last_seen: datetime
    created_at: datetime

    class Config:
        from_attributes = True
