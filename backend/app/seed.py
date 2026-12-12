from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.models.message import Message, MessageReceipt
from app.models.reaction import MessageReaction

def seed_database():
    db = SessionLocal()
    try:
        # 1. Clean existing tables safely
        print("Wiping existing records for a clean seed...")
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)

        # 2. Create Mock Users
        print("Creating mock users...")
        users_data = [
            {"username": "kavish", "phone": "+919999999999", "display_name": "Kavish", "avatar_url": "https://api.dicebear.com/7.x/adventurer/svg?seed=kavish"},
            {"username": "alice", "phone": "+12025550143", "display_name": "Alice Smith", "avatar_url": "https://api.dicebear.com/7.x/adventurer/svg?seed=alice"},
            {"username": "bob", "phone": "+12025550199", "display_name": "Bob Johnson", "avatar_url": "https://api.dicebear.com/7.x/adventurer/svg?seed=bob"},
            {"username": "charlie", "phone": "+12025550121", "display_name": "Charlie Brown", "avatar_url": "https://api.dicebear.com/7.x/adventurer/svg?seed=charlie"}
        ]
        
        users_list = []
        for u in users_data:
            user = User(
                username=u["username"],
                phone=u["phone"],
                display_name=u["display_name"],
                password_hash=get_password_hash("password123"), # Standard password
                avatar_url=u["avatar_url"],
                status="online" if u["username"] in ["kavish", "alice"] else "offline",
                last_seen=datetime.utcnow() - timedelta(minutes=15)
            )
            db.add(user)
            users_list.append(user)
        db.commit()

        # Resolve user references
        kavish, alice, bob, charlie = users_list

        # 3. Form Contact Relationships
        print("Setting up user contacts...")
        kavish.contacts.extend([alice, bob])
        alice.contacts.extend([kavish, bob, charlie])
        bob.contacts.extend([kavish, alice])
        db.commit()

        # 4. Create 1-on-1 Conversation (Kavish <-> Alice)
        print("Seeding 1-on-1 conversations...")
        conv_1to1 = Conversation(is_group=False, updated_at=datetime.utcnow())
        db.add(conv_1to1)
        db.commit()

        mem_kavish = ConversationMember(conversation_id=conv_1to1.id, user_id=kavish.id, role="member")
        mem_alice = ConversationMember(conversation_id=conv_1to1.id, user_id=alice.id, role="member")
        db.add_all([mem_kavish, mem_alice])
        db.commit()

        # Seed Messages for 1-on-1
        messages_1to1 = [
            {"sender": alice, "content": "Hey Kavish! How is the development of the Signal Clone going?", "offset": 10},
            {"sender": kavish, "content": "Hey Alice! It's going great! The backend architecture is fully complete and structured.", "offset": 8},
            {"sender": alice, "content": "Awesome! Is real-time chat supported yet?", "offset": 6},
            {"sender": kavish, "content": "Yes, we just finished setting up WebSocket channels, typing indicators, and double-check read receipts!", "offset": 4},
            {"sender": alice, "content": "That is incredible! Let's test out the group chat features next.", "offset": 2}
        ]

        for m in messages_1to1:
            msg = Message(
                conversation_id=conv_1to1.id,
                sender_id=m["sender"].id,
                content=m["content"],
                created_at=datetime.utcnow() - timedelta(minutes=m["offset"])
            )
            db.add(msg)
            db.commit()
            db.refresh(msg)

            # Mark all as read except the last incoming one from Alice to simulate an unread count
            is_last_alice_msg = (m["sender"] == alice and m["offset"] == 2)
            
            # Receipts
            r1 = MessageReceipt(message_id=msg.id, user_id=kavish.id, status="delivered" if is_last_alice_msg else "read")
            r2 = MessageReceipt(message_id=msg.id, user_id=alice.id, status="read")
            db.add_all([r1, r2])
            
            # Add reaction to Alice's first message
            if m["offset"] == 10:
                reaction = MessageReaction(message_id=msg.id, user_id=kavish.id, emoji="👍")
                db.add(reaction)
        
        db.commit()

        # 5. Create Group Conversation (Development Team)
        print("Seeding group chat...")
        group_conv = Conversation(
            name="AI/ML Study Group",
            is_group=True,
            avatar_url="https://api.dicebear.com/7.x/identicon/svg?seed=study",
            updated_at=datetime.utcnow()
        )
        db.add(group_conv)
        db.commit()

        # Add all members to Group (Kavish is Admin)
        g_kavish = ConversationMember(conversation_id=group_conv.id, user_id=kavish.id, role="admin")
        g_alice = ConversationMember(conversation_id=group_conv.id, user_id=alice.id, role="member")
        g_bob = ConversationMember(conversation_id=group_conv.id, user_id=bob.id, role="member")
        db.add_all([g_kavish, g_alice, g_bob])
        db.commit()

        # Seed group messages
        sys_msg = Message(
            conversation_id=group_conv.id,
            sender_id=kavish.id,
            content="Kavish created group 'AI/ML Study Group'",
            msg_type="system",
            created_at=datetime.utcnow() - timedelta(hours=1)
        )
        db.add(sys_msg)
        db.commit()

        group_msgs = [
            {"sender": kavish, "content": "Welcome to the group everyone! Let's use this to discuss our computer vision models.", "offset": 30},
            {"sender": bob, "content": "Awesome. Glad to be here! Are we reviewing VGG or ResNet architectures today?", "offset": 25},
            {"sender": alice, "content": "Let's definitely review Residual Connections and Batch Normalization. They make a huge difference in training depth.", "offset": 20}
        ]

        for gm in group_msgs:
            gmsg = Message(
                conversation_id=group_conv.id,
                sender_id=gm["sender"].id,
                content=gm["content"],
                created_at=datetime.utcnow() - timedelta(minutes=gm["offset"])
            )
            db.add(gmsg)
            db.commit()
            db.refresh(gmsg)

            # Create receipts for group members
            for u in [kavish, alice, bob]:
                db.add(MessageReceipt(message_id=gmsg.id, user_id=u.id, status="read"))
        
        db.commit()

        print("SUCCESS: Mock data successfully seeded! Database is ready for deployment and evaluation.")

    except Exception as e:
        db.rollback()
        print(f"ERROR: Seeding failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
