from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.conversation import ConversationMember
from app.models.message import Message, MessageReceipt
from app.schemas.message import (
    MessageResponse,
    ReactionResponseSchema,
    MessageReplyPreview,
)

router = APIRouter(prefix="/conversations", tags=["Messages"])

@router.get("/{conversation_id}/messages", response_model=List[MessageResponse])
def get_message_history(
    conversation_id: int, 
    limit: int = 50, 
    skip: int = 0,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    # Verify client is member of requested conversation
    member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this conversation thread"
        )

    # Load messages sorted chronologically
    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(Message.created_at.desc()).offset(skip).limit(limit).all()

    # Re-sort to standard order (ascending) for client render
    messages.reverse()

    response = []
    for msg in messages:
        # Resolve delivery/read status
        target_receipt = db.query(MessageReceipt).filter(
            MessageReceipt.message_id == msg.id,
            MessageReceipt.user_id != current_user.id
        ).first()
        
        status_val = "sent"
        if target_receipt:
            status_val = target_receipt.status

        # Serialize emoji reactions for this message
        msg_reactions = []
        if hasattr(msg, "reactions") and msg.reactions:
            msg_reactions = [
                ReactionResponseSchema(
                    id=r.id,
                    message_id=r.message_id,
                    user_id=r.user_id,
                    emoji=r.emoji
                ) for r in msg.reactions
            ]

        # Resolve Replied-To quoted message details
        replied_to_data = None
        if msg.reply_to_id:
            parent_msg = db.query(Message).filter(Message.id == msg.reply_to_id).first()
            if parent_msg:
                replied_to_data = MessageReplyPreview(
                    id=parent_msg.id,
                    sender_id=parent_msg.sender_id,
                    content=parent_msg.content,
                    msg_type=parent_msg.msg_type
                )

        response.append(MessageResponse(
            id=msg.id,
            conversation_id=msg.conversation_id,
            sender_id=msg.sender_id,
            content=msg.content,
            msg_type=msg.msg_type,
            attachment_url=msg.attachment_url,
            reply_to_id=msg.reply_to_id,
            is_disappearing=msg.is_disappearing,
            disappearing_timer=msg.disappearing_timer,
            created_at=msg.created_at,
            status=status_val,
            reactions=msg_reactions,
            replied_to=replied_to_data
        ))

    return response

@router.post("/{conversation_id}/read", status_code=status.HTTP_200_OK)
def mark_conversation_as_read(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Marks all unread messages in this conversation as read for the current user."""
    # Find all unread receipts for the current user on messages in this conversation
    receipts = (
        db.query(MessageReceipt)
        .join(Message, MessageReceipt.message_id == Message.id)
        .filter(
            Message.conversation_id == conversation_id,
            Message.sender_id != current_user.id,
            MessageReceipt.user_id == current_user.id,
            MessageReceipt.status != "read",
        )
        .all()
    )

    for receipt in receipts:
        receipt.status = "read"

    db.commit()
    return {"detail": "Marked as read", "count": len(receipts), "conversation_id": conversation_id}
