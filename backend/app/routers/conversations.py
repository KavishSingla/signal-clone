from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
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
    existing_conv = db.query(Conversation).join(ConversationMember).filter(
        Conversation.is_group == False,
        ConversationMember.user_id.in_([current_user.id, recipient_id])
    ).group_by(Conversation.id).having(db.func.count(Conversation.id) == 2).first()

    if existing_conv:
        # Construct and return structured response
        return build_conversation_response(existing_conv, current_user.id, db)

    # Otherwise, create a new 1-to-1 conversation
    new_conversation = Conversation(is_group=False)
    db.add(new_conversation)
    db.commit()
    db.refresh(new_conversation)

    # Add both users as conversation members
    member1 = ConversationMember(conversation_id=new_conversation.id, user_id=current_user.id, role="member")
    member2 = ConversationMember(conversation_id=new_conversation.id, user_id=recipient_id, role="member")
    db.add_all([member1, member2])
    db.commit()

    return build_conversation_response(new_conversation, current_user.id, db)


@router.get("/", response_model=List[ConversationResponse])
def list_my_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Get all conversations where the logged-in user is a member
    conversations = db.query(Conversation).join(ConversationMember).filter(
        ConversationMember.user_id == current_user.id
    ).all()

    response_list = []
    for conv in conversations:
        response_list.append(build_conversation_response(conv, current_user.id, db))

    # Sort conversations by most recent activity (updated_at)
    response_list.sort(key=lambda x: x.updated_at, reverse=True)
    return response_list


def build_conversation_response(conv: Conversation, current_user_id: int, db: Session) -> ConversationResponse:
    # 1. Compute unread count (messages in conversation not sent by current user, missing an update read-receipt)
    unread_count = db.query(Message).join(MessageReceipt).filter(
        Message.conversation_id == conv.id,
        Message.sender_id != current_user_id,
        MessageReceipt.user_id == current_user_id,
        MessageReceipt.status != "read"
    ).count()

    # 2. Get the last message in this conversation
    last_msg = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.created_at.desc()).first()
    last_msg_preview = None
    if last_msg:
        last_msg_preview = MessagePreview(
            id=last_msg.id,
            sender_id=last_msg.sender_id,
            content=last_msg.content,
            msg_type=last_msg.msg_type,
            created_at=last_msg.created_at
        )

    # 3. Find other member profiles if it's a 1-to-1 chat
    other_member_response = None
    if not conv.is_group:
        other_member_association = db.query(ConversationMember).filter(
            ConversationMember.conversation_id == conv.id,
            ConversationMember.user_id != current_user_id
        ).first()
        if other_member_association:
            other_user = other_member_association.user
            other_member_response = UserResponse(
                id=other_user.id,
                username=other_user.username,
                phone=other_user.phone,
                display_name=other_user.display_name,
                avatar_url=other_user.avatar_url,
                status=other_user.status,
                last_seen=other_user.last_seen,
                created_at=other_user.created_at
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
