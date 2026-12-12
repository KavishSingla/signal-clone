from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.schemas.user import UserResponse
from app.schemas.conversation import ContactAddRequest, ConversationResponse
from app.routers.conversations import build_conversation_response

router = APIRouter(prefix="/contacts", tags=["Contacts"])

@router.post("/add", response_model=ConversationResponse)
def add_contact(
    payload: ContactAddRequest, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    # 1. Find user to add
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

    # 2. Add to contacts relationship if not already added
    if contact_user not in current_user.contacts:
        current_user.contacts.append(contact_user)
        db.commit()

    # 3. Ensure a 1-to-1 conversation exists (Clean SQLite subquery method)
    user1_convs = db.query(ConversationMember.conversation_id).filter(
        ConversationMember.user_id == current_user.id
    ).subquery()

    existing_conv = db.query(Conversation).join(
        ConversationMember, Conversation.id == ConversationMember.conversation_id
    ).filter(
        Conversation.is_group == False,
        ConversationMember.user_id == contact_user.id,
        Conversation.id.in_(user1_convs)
    ).first()

    if not existing_conv:
        new_conv = Conversation(is_group=False)
        db.add(new_conv)
        db.commit()
        db.refresh(new_conv)

        m1 = ConversationMember(conversation_id=new_conv.id, user_id=current_user.id, role="member")
        m2 = ConversationMember(conversation_id=new_conv.id, user_id=contact_user.id, role="member")
        db.add_all([m1, m2])
        db.commit()
        existing_conv = new_conv

    return build_conversation_response(existing_conv, current_user.id, db)


@router.get("/", response_model=List[UserResponse])
@router.get("", response_model=List[UserResponse])
def get_contacts(current_user: User = Depends(get_current_user)):
    """Returns the list of contacts saved by the current user."""
    return current_user.contacts


@router.get("/search", response_model=List[UserResponse])
@router.get("/search/", response_model=List[UserResponse])
def search_global_users(
    q: str = "", 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Global search across usernames, display names, and phone numbers."""
    if not q or len(q.strip()) < 2:
        return []

    term = q.strip()
    users = db.query(User).filter(
        (User.id != current_user.id) & 
        (
            User.username.ilike(f"%{term}%") | 
            User.display_name.ilike(f"%{term}%") | 
            User.phone.ilike(f"%{term}%")
        )
    ).limit(10).all()

    return users


from pydantic import BaseModel

class ContactUpdateRequest(BaseModel):
    display_name: str

@router.put("/{contact_id}", response_model=UserResponse)
def update_contact_details(
    contact_id: int,
    payload: ContactUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contact = db.query(User).filter(User.id == contact_id).first()
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contact not found"
        )

    contact.display_name = payload.display_name.strip()
    db.commit()
    db.refresh(contact)
    return contact
