from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import List
from datetime import datetime

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.models.message import Message, MessageReceipt
from app.schemas.conversation import ConversationResponse, ConversationCreateRequest, MessagePreview
from app.schemas.user import UserResponse

router = APIRouter(prefix="/conversations", tags=["Conversations"])

@router.post("/", response_model=ConversationResponse)
@router.post("", response_model=ConversationResponse)
def get_or_create_1to1_conversation(
    payload: ConversationCreateRequest, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    recipient_id = payload.recipient_id
    
    if recipient_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot start a conversation with yourself"
        )
    
    # Check if recipient user exists
    recipient = db.query(User).filter(User.id == recipient_id).first()
    if not recipient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipient user does not exist"
        )

    # Query existing 1-on-1 conversation involving both users
    # Subquery method is cleaner and 100% SQLite-safe
    user1_convs = db.query(ConversationMember.conversation_id).filter(
        ConversationMember.user_id == current_user.id
    ).subquery()

    existing_conv = db.query(Conversation).join(
        ConversationMember, Conversation.id == ConversationMember.conversation_id
    ).filter(
        Conversation.is_group == False,
        ConversationMember.user_id == recipient_id,
        Conversation.id.in_(user1_convs)
    ).first()

    if existing_conv:
        return build_conversation_response(existing_conv, current_user.id, db)

    # Otherwise create new 1-to-1 conversation
    new_conversation = Conversation(is_group=False)
    db.add(new_conversation)
    db.commit()
    db.refresh(new_conversation)

    member1 = ConversationMember(conversation_id=new_conversation.id, user_id=current_user.id, role="member")
    member2 = ConversationMember(conversation_id=new_conversation.id, user_id=recipient_id, role="member")
    db.add_all([member1, member2])
    db.commit()

    return build_conversation_response(new_conversation, current_user.id, db)


@router.get("/", response_model=List[ConversationResponse])
@router.get("", response_model=List[ConversationResponse])
def list_my_conversations(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    conversations = db.query(Conversation).join(ConversationMember).filter(
        ConversationMember.user_id == current_user.id
    ).all()

    response_list = []
    for conv in conversations:
        response_list.append(build_conversation_response(conv, current_user.id, db))

    response_list.sort(key=lambda x: x.updated_at, reverse=True)
    return response_list


def build_conversation_response(conv: Conversation, current_user_id: int, db: Session) -> ConversationResponse:
    unread_count = db.query(Message).join(MessageReceipt).filter(
        Message.conversation_id == conv.id,
        Message.sender_id != current_user_id,
        MessageReceipt.user_id == current_user_id,
        MessageReceipt.status != "read"
    ).count()

    last_msg = db.query(Message).filter(
        Message.conversation_id == conv.id
    ).order_by(Message.created_at.desc()).first()

    last_msg_preview = None
    if last_msg:
        last_msg_preview = MessagePreview(
            id=last_msg.id,
            sender_id=last_msg.sender_id,
            content=last_msg.content,
            msg_type=last_msg.msg_type,
            created_at=last_msg.created_at
        )

    other_member_response = None
    if not conv.is_group:
        other_assoc = db.query(ConversationMember).filter(
            ConversationMember.conversation_id == conv.id,
            ConversationMember.user_id != current_user_id
        ).first()
        
        if other_assoc and other_assoc.user:
            u = other_assoc.user
            other_member_response = UserResponse(
                id=u.id,
                username=u.username,
                phone=u.phone,
                display_name=u.display_name,
                avatar_url=u.avatar_url,
                status=u.status,
                last_seen=u.last_seen,
                created_at=u.created_at
            )

    return ConversationResponse(
        id=conv.id,
        name=conv.name if conv.is_group else (other_member_response.display_name if other_member_response else "Signal User"),
        is_group=conv.is_group,
        avatar_url=conv.avatar_url if conv.is_group else (other_member_response.avatar_url if other_member_response else None),
        disappearing_timer=conv.disappearing_timer,
        updated_at=conv.updated_at,
        unread_count=unread_count,
        last_message=last_msg_preview,
        other_member=other_member_response
    )



@router.delete("/{conversation_id}", status_code=status.HTTP_200_OK)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify membership
    member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this conversation"
        )

    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )

    # For 1-on-1 or groups, remove the conversation and cascading messages/members
    db.delete(conversation)
    db.commit()
    return {"detail": "Conversation deleted successfully", "id": conversation_id}


@router.delete("/{conversation_id}/messages", status_code=status.HTTP_200_OK)
def clear_conversation_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this conversation"
        )

    # Delete all messages in this conversation
    db.query(Message).filter(Message.conversation_id == conversation_id).delete()
    db.commit()
    return {"detail": "Messages cleared successfully", "conversation_id": conversation_id}
