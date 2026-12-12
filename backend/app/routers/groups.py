from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.models.message import Message, MessageReceipt
from app.schemas.group import GroupCreate, GroupMemberResponse, MemberAddRequest, MemberRemoveRequest
from app.schemas.conversation import ConversationResponse
from app.routers.conversations import build_conversation_response

router = APIRouter(prefix="/conversations", tags=["Group Management"])

@router.post("/groups", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_group_conversation(
    payload: GroupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Initialize a new Group Conversation
    new_group = Conversation(
        name=payload.name,
        is_group=True,
        avatar_url=payload.avatar_url
    )
    db.add(new_group)
    db.commit()
    db.refresh(new_group)

    # 2. Add creator as group Admin
    admin_member = ConversationMember(
        conversation_id=new_group.id,
        user_id=current_user.id,
        role="admin"
    )
    db.add(admin_member)

    # 3. Add initial group members
    added_ids = {current_user.id} # Avoid duplicate insertions
    for uid in payload.initial_member_ids:
        if uid == current_user.id or uid in added_ids:
            continue
        
        # Verify the user exists in database before adding
        user_exists = db.query(User).filter(User.id == uid).first()
        if user_exists:
            member_entry = ConversationMember(
                conversation_id=new_group.id,
                user_id=uid,
                role="member"
            )
            db.add(member_entry)
            added_ids.add(uid)

    db.commit()

    # Create a system message announcing group creation (Clean Single-Quote format)
    creation_msg = Message(
        conversation_id=new_group.id,
        sender_id=current_user.id,
        content=f"{current_user.display_name} created group '{payload.name}'",
        msg_type="system"
    )
    db.add(creation_msg)
    db.commit()
    db.refresh(creation_msg)

    # Initialize unread receipts for all members
    for mid in added_ids:
        status_val = "read" if mid == current_user.id else "sent"
        receipt = MessageReceipt(message_id=creation_msg.id, user_id=mid, status=status_val)
        db.add(receipt)
    db.commit()

    return build_conversation_response(new_group, current_user.id, db)


@router.get("/{conversation_id}/members", response_model=List[GroupMemberResponse])
def get_group_members_list(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Ensure current user is indeed a member of this conversation
    is_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not is_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be a member of this conversation to list its participants"
        )

    members = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id
    ).all()
    return members


@router.post("/{conversation_id}/members", response_model=GroupMemberResponse)
def add_member_to_group(
    conversation_id: int,
    payload: MemberAddRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Locate group conversation
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation or not conversation.is_group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group conversation not found"
        )

    # 2. Check if current user is an Admin
    current_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not current_member or current_member.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only group administrators can add new members"
        )

    # 3. Check if recipient user exists
    new_user = db.query(User).filter(User.id == payload.user_id).first()
    if not new_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User to add does not exist"
        )

    # 4. Check if they are already in the group
    already_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == payload.user_id
    ).first()

    if already_member:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this group"
        )

    # 5. Add user
    new_member = ConversationMember(
        conversation_id=conversation_id,
        user_id=payload.user_id,
        role="member"
    )
    db.add(new_member)
    db.commit()

    # Append system log message
    system_msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=f"{current_user.display_name} added {new_user.display_name} to the group",
        msg_type="system"
    )
    db.add(system_msg)
    db.commit()

    db.refresh(new_member)
    return new_member


@router.delete("/{conversation_id}/members", status_code=status.HTTP_200_OK)
def remove_member_from_group(
    conversation_id: int,
    payload: MemberRemoveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Check conversation exists
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation or not conversation.is_group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group conversation not found"
        )

    # 2. Authenticate requester's permissions (Must be Admin or the member leaving themselves)
    requester_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not requester_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not associated with this group"
        )

    is_leaving_self = (current_user.id == payload.user_id)
    if requester_member.role != "admin" and not is_leaving_self:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only group administrators can remove members"
        )

    # 3. Retrieve member to delete
    member_to_remove = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == payload.user_id
    ).first()

    if not member_to_remove:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target member not found in this group"
        )

    target_user = member_to_remove.user
    db.delete(member_to_remove)
    db.commit()

    # Append system message describing departure
    exit_text = f"{target_user.display_name} left the group" if is_leaving_self else f"{current_user.display_name} removed {target_user.display_name} from the group"
    system_msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=exit_text,
        msg_type="system"
    )
    db.add(system_msg)
    db.commit()

    return {"detail": "Successfully removed user from the group", "user_id": payload.user_id}


@router.delete("/{conversation_id}/members/{target_user_id}", status_code=status.HTTP_200_OK)
def remove_member_by_id(
    conversation_id: int,
    target_user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Check conversation exists
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation or not conversation.is_group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group conversation not found"
        )

    # 2. Authenticate requester's permissions (Must be Admin or leaving self)
    requester_member = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id
    ).first()

    if not requester_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not associated with this group"
        )

    is_leaving_self = (current_user.id == target_user_id)
    if requester_member.role != "admin" and not is_leaving_self:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only group administrators can remove members"
        )

    # 3. Retrieve member to delete
    member_to_remove = db.query(ConversationMember).filter(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == target_user_id
    ).first()

    if not member_to_remove:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target member not found in this group"
        )

    target_user = member_to_remove.user
    db.delete(member_to_remove)
    db.commit()

    # Append system message describing departure
    exit_text = (
        f"{target_user.display_name} left the group"
        if is_leaving_self
        else f"{current_user.display_name} removed {target_user.display_name} from the group"
    )
    system_msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=exit_text,
        msg_type="system"
    )
    db.add(system_msg)
    db.commit()

    return {"detail": "Successfully removed user from the group", "user_id": target_user_id}
