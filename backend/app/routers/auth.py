from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from datetime import datetime

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_password_hash, verify_password, create_access_token
from app.models.user import User
from app.schemas.user import UserRegister, OTPVerify, UserLogin, Token, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# Simple dictionary to store pending registrations needing OTP verification
# format: { phone: UserRegister_Data }
pending_registrations = {}

# Current active user helper function (Route Guard)
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    return user

@router.post("/register", status_code=status.HTTP_200_OK)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.phone == user_data.phone)
    ).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or phone number is already registered"
        )
    
    # Place registration in temporary pending list and request verification
    pending_registrations[user_data.phone] = user_data
    return {
        "message": "OTP sent! Please complete verification using the fixed mock OTP '123456'",
        "phone": user_data.phone
    }

@router.post("/verify-otp", response_model=UserResponse)
def verify_otp(otp_data: OTPVerify, db: Session = Depends(get_db)):
    # Check mock OTP matches requirement
    if otp_data.otp != "123456":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP code. Use fixed OTP '123456'"
        )
    
    # Retrieve pending registration
    user_data = pending_registrations.get(otp_data.phone)
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pending registration found for this phone number."
        )
    
    # Ensure double-registration isn't processed
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.phone == user_data.phone)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or phone number was already taken during verification"
        )

    # Save user to SQLite DB
    db_user = User(
        username=user_data.username,
        phone=user_data.phone,
        password_hash=get_password_hash(user_data.password),
        display_name=user_data.display_name,
        avatar_url=user_data.avatar_url,
        status="online",
        last_seen=datetime.utcnow()
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Clear verified credentials from memory
    pending_registrations.pop(otp_data.phone, None)
    
    return db_user

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    # Authenticate by either username or phone
    db_user = db.query(User).filter(
        (User.username == login_data.phone_or_username) | 
        (User.phone == login_data.phone_or_username)
    ).first()
    
    if not db_user or not verify_password(login_data.password, db_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect phone/username or password"
        )
    
    # Update status to online upon login
    db_user.status = "online"
    db_user.last_seen = datetime.utcnow()
    db.commit()
    
    access_token = create_access_token(subject=db_user.id)
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
