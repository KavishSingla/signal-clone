from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.orm import Session
from jose import jwt, JWTError
import json
from datetime import datetime

from app.core.database import SessionLocal
from app.core.config import settings
from app.models.user import User
from app.models.conversation import ConversationMember
from app.models.message import Message, MessageReceipt
from app.services.websocket_manager import manager

router = APIRouter(tags=["WebSockets"])


def get_ws_user(token: str, db: Session) -> User:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        return db.query(User).filter(User.id == int(user_id)).first()
    except JWTError:
        return None


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    db = SessionLocal()
    user = get_ws_user(token, db)
    
    if not user:
        await websocket.close(code=4008)
        db.close()
        return

    user.status = "online"
    db.commit()
    
    await manager.connect(user.id, websocket)

    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            event = payload.get("event")
            conversation_id = payload.get("conversation_id")

            # Verify conversation membership
            member_record = db.query(ConversationMember).filter(
                ConversationMember.conversation_id == conversation_id,
                ConversationMember.user_id == user.id
            ).first()
            if not member_record:
                continue

            all_members = db.query(ConversationMember).filter(
                ConversationMember.conversation_id == conversation_id
            ).all()
            member_ids = [m.user_id for m in all_members]

            # --------------------------------------------------
            # 1. MESSAGE EVENT (supports text and replies)
            # --------------------------------------------------
            if event == "message":
                content = payload.get("content")
                if not content:
                    continue

                new_msg = Message(
                    conversation_id=conversation_id,
                    sender_id=user.id,
                    content=content,
                    msg_type=payload.get("msg_type", "text"),
                    reply_to_id=payload.get("reply_to_id")
                )
                db.add(new_msg)
                db.commit()
                db.refresh(new_msg)

                # Initialize receipts for everyone in conversation
                receipts = []
                for mid in member_ids:
                    status_val = "read" if mid == user.id else "sent"
                    receipt = MessageReceipt(message_id=new_msg.id, user_id=mid, status=status_val)
                    receipts.append(receipt)
                db.add_all(receipts)
                db.commit()

                # If replying, look up the parent message for instant preview
                replied_to_data = None
                if new_msg.reply_to_id:
                    parent_msg = db.query(Message).filter(Message.id == new_msg.reply_to_id).first()
                    if parent_msg:
                        replied_to_data = {
                            "id": parent_msg.id,
                            "sender_id": parent_msg.sender_id,
                            "content": parent_msg.content,
                            "msg_type": parent_msg.msg_type
                        }

                broadcast_data = {
                    "event": "message",
                    "id": new_msg.id,
                    "conversation_id": conversation_id,
                    "sender_id": user.id,
                    "content": content,
                    "msg_type": new_msg.msg_type,
                    "reply_to_id": new_msg.reply_to_id,
                    "replied_to": replied_to_data,
                    "created_at": new_msg.created_at.isoformat(),
                    "status": "sent"
                }
                await manager.broadcast_to_conversation(broadcast_data, member_ids)

            # --------------------------------------------------
            # 2. TYPING EVENT
            # --------------------------------------------------
            elif event == "typing":
                typing_data = {
                    "event": "typing",
                    "conversation_id": conversation_id,
                    "user_id": user.id,
                    "is_typing": payload.get("is_typing", False)
                }
                other_members = [mid for mid in member_ids if mid != user.id]
                for omit in other_members:
                    await manager.send_personal_message(typing_data, omit)

            # --------------------------------------------------
            # 3. RECEIPT EVENT (delivered / read)
            # --------------------------------------------------
            elif event == "receipt":
                message_id = payload.get("message_id")
                status_type = payload.get("status")
                if not message_id or status_type not in ["delivered", "read"]:
                    continue

                receipt = db.query(MessageReceipt).filter(
                    MessageReceipt.message_id == message_id,
                    MessageReceipt.user_id == user.id
                ).first()

                if receipt:
                    if (status_type == "read" and receipt.status != "read") or \
                       (status_type == "delivered" and receipt.status == "sent"):
                        receipt.status = status_type
                        db.commit()

                        receipt_data = {
                            "event": "receipt",
                            "conversation_id": conversation_id,
                            "message_id": message_id,
                            "user_id": user.id,
                            "status": status_type
                        }
                        await manager.broadcast_to_conversation(receipt_data, member_ids)

    except WebSocketDisconnect:
        manager.disconnect(user.id, websocket)
        if user.id not in manager.active_connections:
            user.status = "offline"
            user.last_seen = datetime.utcnow()
            db.commit()
    finally:
        db.close()
