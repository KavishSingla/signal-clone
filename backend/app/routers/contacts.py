from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.schemas.user import UserResponse
from app.schemas.conversation import ContactAddRequest

router = APIRouter(prefix="/contacts", tags=["Contacts"])

@router.post("/add", response_model=UserResponse)
def add_contact(payload: ContactAddRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Find user to add
    contact_user = db.query(User).filter(
        (User.username == payload.contact_username_or_phone) | 
        (User.phone == payload.contact_username_or_phone)
    ).first()

    if not contact_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found with provided username or phone number"
        )

    if contact_user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot add yourself to your contacts list"
        )

    # Check if already added
    if contact_user in current_user.contacts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already in your contacts list"
        )

    # Establish dynamic association
    current_user.contacts.append(contact_user)
    db.commit()
    return contact_user

@router.get("/", response_model=List[UserResponse])
def get_contacts(current_user: User = Depends(get_current_user)):
    return current_user.contacts

@router.get("/search", response_model=List[UserResponse])
def search_global_users(q: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if len(q) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Search query parameter 'q' must be at least 2 characters long"
        )
    # Exclude current user from global user search results
    users = db.query(User).filter(
        (User.id != current_user.id) & 
        ((User.username.ilike(f"%{q}%")) | (User.display_name.ilike(f"%{q}%")) | (User.phone.ilike(f"%{q}%")))
    ).limit(10).all()
    return users
