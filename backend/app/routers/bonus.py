from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
import os
import uuid
from typing import List
from datetime import datetime

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.models.message import Message, MessageReceipt
from app.models.reaction import MessageReaction
from app.schemas.bonus import ReactionRequest, ReactionResponse, DisappearingTimerUpdate, AttachmentResponse

router = APIRouter(tags=["Bonus Features"])

# Static storage setup for media files
UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 1. ATTACHMENT UPLOAD ENDPOINT
@router.post("/attachments/upload", response_model=AttachmentResponse, status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    # Verify file extension/mime type
    allowed_extensions = [".jpg", ".jpeg", ".png", ".gif", ".pdf", ".txt", ".docx", ".zip"]
    file_ext = os.path.splitext(file.filename)[1].lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File type not supported. Allowed formats: images, PDFs, text documents, docx, zip."
        )

    # Make filename unique to prevent collision
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save file attachment: {str(e)}"
        )

    # Return download url referencing the backend static file server path
    file_url = f"/static/uploads/{unique_filename}"
    return AttachmentResponse(
        filename=file.filename,
        content_type=file.content_type,
        url=file_url
    )

# 2. DISAPPEARING MESSAGES CONFIGURATION
@router.put("/conversations/{conversation_id}/disappearing", status_code=status.HTTP_200_OK)
def update_disappearing_timer(
    conversation_id: int,
    payload: DisappearingTimerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify conversation exists and user belongs to it
    membership = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be a participant of this conversation to edit properties"
        )

    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    conversation.disappearing_timer = payload.timer_seconds
    conversation.updated_at = datetime.utcnow()
    db.commit()

    # Append informational system message update
    system_text = f"Disappearing messages turned off" if payload.timer_seconds == 0 else f"Disappearing messages set to {payload.timer_seconds} seconds"
    system_msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=system_text,
        msg_type="system"
    )
    db.add(system_msg)
    db.commit()

    return {
        "message": "Disappearing messages timer updated successfully",
        "timer_seconds": payload.timer_seconds
    }

# 3. MESSAGE REACTION ENDPOINTS
@router.post("/messages/{message_id}/reactions", response_model=ReactionResponse, status_code=status.HTTP_201_CREATED)
def add_message_reaction(
    message_id: int,
    payload: ReactionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify message exists
    message = db.query(Message).filter(Message.id == message_id).first()
    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found"
        )

    # Verify user belongs to the conversation
    membership = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == message.conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot react to messages in a conversation you aren't part of"
        )

    # If reaction by this user already exists, update the emoji
    existing_reaction = db.query(MessageReaction).filter(
        MessageReaction.message_id == message_id,
        MessageReaction.user_id == current_user.id
    ).first()

    if existing_reaction:
        existing_reaction.emoji = payload.emoji
        db.commit()
        db.refresh(existing_reaction)
        return existing_reaction

    # Else create a new reaction record
    new_reaction = MessageReaction(
        message_id=message_id,
        user_id=current_user.id,
        emoji=payload.emoji
    )
    db.add(new_reaction)
    db.commit()
    db.refresh(new_reaction)
    return new_reaction

@router.delete("/messages/{message_id}/reactions", status_code=status.HTTP_200_OK)
def remove_message_reaction(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reaction = db.query(MessageReaction).filter(
        MessageReaction.message_id == message_id,
        MessageReaction.user_id == current_user.id
    ).first()

    if not reaction:
        raise HTTPException(
            status_code=status.HTTP_444_NOT_FOUND,
            detail="Reaction not found on this message for the current user"
        )

    db.delete(reaction)
    db.commit()
    return {"detail": "Reaction removed successfully", "message_id": message_id}
