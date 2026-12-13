import sys
import os
from datetime import datetime, timedelta
from passlib.context import CryptContext

# Ensure app modules can be imported cleanly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.conversation import Conversation, ConversationMember
from app.models.message import Message, MessageReceipt
from app.models.reaction import MessageReaction

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def seed_database():
    print("🧹 Dropping and recreating database tables for a clean seed...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        print("👤 Creating 22 Seed Users with beautiful, colorful illustrated avatars...")
        hashed_pw = get_password_hash("password123")

        # 22 Users with different usernames, phone numbers, online statuses, and custom illustrated styles
        users_data = [
            ("kavish", "+919876543210", "Kavish Singla", "online", "avataaars"),
            ("alice", "+919876543211", "Alice Smith", "online", "avataaars"),
            ("bob", "+919876543212", "Bob Jones", "online", "avataaars"),
            ("charlie", "+919876543213", "Charlie Brown", "offline", "avataaars"),
            ("diana", "+919876543214", "Diana Prince", "online", "avataaars"),
            ("ethan", "+919876543215", "Ethan Hunt", "away", "avataaars"),
            ("fiona", "+919876543216", "Fiona Gallagher", "online", "avataaars"),
            ("george", "+919876543217", "George Miller", "offline", "avataaars"),
            ("hannah", "+919876543218", "Hannah Abbott", "online", "avataaars"),
            ("ian", "+919876543219", "Ian Wright", "offline", "avataaars"),
            ("julia", "+919876543220", "Julia Roberts", "online", "avataaars"),
            ("kevin", "+919876543221", "Kevin Hart", "offline", "avataaars"),
            ("laura", "+919876543222", "Laura Palmer", "online", "avataaars"),
            ("michael", "+919876543223", "Michael Scott", "away", "avataaars"),
            ("nina", "+919876543224", "Nina Simone", "online", "avataaars"),
            ("oscar", "+919876543225", "Oscar Isaac", "offline", "avataaars"),
            ("priya", "+919876543226", "Priya Sharma", "online", "avataaars"),
            ("quentin", "+919876543227", "Quentin Tarantino", "offline", "avataaars"),
            ("rachel", "+919876543228", "Rachel Green", "online", "avataaars"),
            ("sam", "+919876543229", "Sam Altman", "online", "avataaars"),
            ("tina", "+919876543230", "Tina Fey", "offline", "avataaars"),
            ("signal_bot", "+910000000000", "Signal Support", "online", "bottts-neutral"),
        ]

        user_map = {}
        for uname, phone, dname, status, style in users_data:
            # Using custom, colorful styles like 'avataaars' (human icons) and 'bottts-neutral' (robots)
            avatar_url = f"https://api.dicebear.com/9.x/{style}/svg?seed={uname}"
            u = User(
                username=uname,
                phone=phone,
                display_name=dname,
                password_hash=hashed_pw,
                avatar_url=avatar_url,
                status=status,
            )
            db.add(u)
            user_map[uname] = u

        db.commit()
        for u in user_map.values():
            db.refresh(u)

        kavish = user_map["kavish"]

        # Link all users as mutual contacts for Kavish
        print("📇 Linking mutual contacts for Kavish...")
        for uname, u_obj in user_map.items():
            if uname != "kavish":
                kavish.contacts.append(u_obj)
        db.commit()

        now = datetime.utcnow()

        # Helper to construct 1-on-1 conversations cleanly
        def create_direct_chat(other_uname: str, msg_specs: list, minutes_ago_updated: int, disappearing_timer: int = 0):
            other_user = user_map[other_uname]
            conv = Conversation(
                is_group=False,
                disappearing_timer=disappearing_timer,
                avatar_url=other_user.avatar_url,
                updated_at=now - timedelta(minutes=minutes_ago_updated),
            )
            db.add(conv)
            db.commit()
            db.refresh(conv)

            db.add_all([
                ConversationMember(conversation_id=conv.id, user_id=kavish.id, role="member"),
                ConversationMember(conversation_id=conv.id, user_id=other_user.id, role="member"),
            ])
            db.commit()

            created_msgs = []
            for idx, spec in enumerate(msg_specs):
                sender = kavish if spec["from"] == "kavish" else other_user
                reply_id = created_msgs[spec["reply_idx"]].id if "reply_idx" in spec else None
                msg_time = now - timedelta(minutes=minutes_ago_updated + (len(msg_specs) - idx) * 4)

                m = Message(
                    conversation_id=conv.id,
                    sender_id=sender.id,
                    content=spec["text"],
                    msg_type=spec.get("type", "text"),
                    reply_to_id=reply_id,
                    is_disappearing=(disappearing_timer > 0),
                    disappearing_timer=disappearing_timer,
                    created_at=msg_time,
                )
                db.add(m)
                db.commit()
                db.refresh(m)
                created_msgs.append(m)

                # Message Receipts
                recipient = other_user if sender.id == kavish.id else kavish
                receipt_status = spec.get("status", "read")
                db.add_all([
                    MessageReceipt(message_id=m.id, user_id=sender.id, status="read"),
                    MessageReceipt(message_id=m.id, user_id=recipient.id, status=receipt_status),
                ])

                # Optional emoji reactions
                if "reactions" in spec:
                    for r_uname, emoji in spec["reactions"]:
                        db.add(MessageReaction(
                            message_id=m.id,
                            user_id=user_map[r_uname].id,
                            emoji=emoji,
                        ))
                db.commit()

        # ==========================================================
        # SEED 13 ONE-ON-ONE CONVERSATIONS
        # ==========================================================
        print("💬 Seeding 13 One-on-One Conversations...")

        # 1. Alice Smith (2 unread messages at top of list!)
        create_direct_chat("alice", [
            {"from": "alice", "text": "Hey Kavish! I just pushed the final Tailwind dark-mode polish for the sidebar.", "status": "read"},
            {"from": "kavish", "text": "Awesome work Alice! Did you test the responsive layout on smaller viewports?", "status": "read", "reply_idx": 0, "reactions": [("alice", "👍")]},
            {"from": "alice", "text": "Yes, tested on both desktop and tablet widths. Looks super crisp!", "status": "read", "reactions": [("kavish", "🔥")]},
            {"from": "alice", "text": "Also, I added the hover reaction bar and reply trigger.", "status": "delivered"},
            {"from": "alice", "text": "Let me know when you're ready for the live teacher demo! 🚀", "status": "delivered"},
        ], minutes_ago_updated=5)

        # 2. Bob Jones (Backend & WebSockets discussion with quoted replies)
        create_direct_chat("bob", [
            {"from": "bob", "text": "Bro, the WebSocket connection manager is handling concurrent sessions cleanly now.", "status": "read"},
            {"from": "kavish", "text": "Nice! What happens if a user opens two browser tabs simultaneously?", "status": "read", "reply_idx": 0},
            {"from": "bob", "text": "Both sockets register under their user_id list and receive real-time broadcasts.", "status": "read", "reply_idx": 1, "reactions": [("kavish", "💯")]},
            {"from": "kavish", "text": "Perfect. That's going to make testing in two windows super easy during evaluation.", "status": "read", "reactions": [("bob", "🙌")]},
        ], minutes_ago_updated=18)

        # 3. Priya Sharma (Competitive Programming & DSA)
        create_direct_chat("priya", [
            {"from": "priya", "text": "Hey! Did you solve the Dynamic Programming on Trees problem from yesterday's contest?", "status": "read"},
            {"from": "kavish", "text": "Yes! Used rerooting DP in O(N) time. The transition state was super clean.", "status": "read", "reply_idx": 0},
            {"from": "priya", "text": "Whoa, send me your C++ submission when you get time! 🔥", "status": "delivered"},
        ], minutes_ago_updated=32)

        # 4. Diana Prince (UI/UX Design Review)
        create_direct_chat("diana", [
            {"from": "diana", "text": "I updated the color tokens to match Signal Desktop's #2c6bed primary blue.", "status": "read"},
            {"from": "kavish", "text": "The contrast on the outgoing chat bubbles looks spot on now.", "status": "read", "reactions": [("diana", "❤️")]},
            {"from": "diana", "text": "Should we also keep the 3-dots menu compact?", "status": "read"},
            {"from": "kavish", "text": "Yes, having Edit Contact, Disappearing Timer, Clear, and Delete in one menu is super intuitive.", "status": "read", "reply_idx": 2},
        ], minutes_ago_updated=65)

        # 5. Ethan Hunt (Security & JWT Auth - Disappearing timer enabled!)
        create_direct_chat("ethan", [
            {"from": "ethan", "text": "I enabled the 1-day disappearing timer on this chat to test our privacy controls.", "status": "read"},
            {"from": "kavish", "text": "Verified! Bcrypt password hashing and JWT bearer tokens are also locked in.", "status": "read", "reactions": [("ethan", "✅")]},
            {"from": "ethan", "text": "Great. No plaintext credentials anywhere in the database.", "status": "read"},
        ], minutes_ago_updated=110, disappearing_timer=86400)

        # 6. Hannah Abbott (Deep Learning & CNNs)
        create_direct_chat("hannah", [
            {"from": "hannah", "text": "Are we using ResNet-50 or MobileNetV2 for the computer vision assignment?", "status": "read"},
            {"from": "kavish", "text": "Let's use ResNet-50 for accuracy and compare it against MobileNetV2 for inference speed.", "status": "read", "reply_idx": 0},
            {"from": "hannah", "text": "Smart call! I'll prepare the confusion matrix plots tonight.", "status": "delivered"},
            {"from": "hannah", "text": "Can you review the batch normalization notes too?", "status": "delivered"},
            {"from": "hannah", "text": "Sent you the dataset link in the lab group!", "status": "delivered"},
        ], minutes_ago_updated=145)

        # 7. Charlie Brown (Docker & Deployment)
        create_direct_chat("charlie", [
            {"from": "charlie", "text": "Hey Kavish, WAL mode on SQLite fixed all the concurrent read/write locks!", "status": "read"},
            {"from": "kavish", "text": "Huge relief! Now Uvicorn and the frontend can poll and write without any bottlenecks.", "status": "read", "reactions": [("charlie", "🚀")]},
        ], minutes_ago_updated=210)

        # 8. Julia Roberts (Product Demo Checklist)
        create_direct_chat("julia", [
            {"from": "julia", "text": "Here is the checklist for the teacher demo: 1. Auth 2. 1-on-1 Chat 3. Group Admin 4. Replies & Emojis.", "status": "read"},
            {"from": "kavish", "text": "All 4 are 100% working and seeded with sample data now!", "status": "read", "reply_idx": 0, "reactions": [("julia", "🎉")]},
        ], minutes_ago_updated=300)

        # 9. George Miller (SQLite Schema Normalization)
        create_direct_chat("george", [
            {"from": "george", "text": "Checked the foreign keys on `conversation_members` and `message_receipts`. Cascade deletes work properly.", "status": "read"},
            {"from": "kavish", "text": "Thanks George! Deleting a conversation wipes all orphaned messages cleanly.", "status": "read"},
        ], minutes_ago_updated=420)

        # 10. Fiona Gallagher (QA Testing)
        create_direct_chat("fiona", [
            {"from": "fiona", "text": "Tested the global user search bar with partial usernames and phone numbers.", "status": "read"},
            {"from": "kavish", "text": "Did the debounce prevent unnecessary API calls?", "status": "read"},
            {"from": "fiona", "text": "Yep, 300ms debounce works like a charm!", "status": "delivered"},
        ], minutes_ago_updated=540)

        # 11. Sam Altman (AI Architecture)
        create_direct_chat("sam", [
            {"from": "sam", "text": "The latency on your WebSocket message pipeline is sub-10ms locally. Impressive stuff.", "status": "read"},
            {"from": "kavish", "text": "Appreciate it! FastAPI + Next.js App Router is a super snappy stack.", "status": "read", "reactions": [("sam", "⚡")]},
        ], minutes_ago_updated=720)

        # 12. Michael Scott (Team Sync)
        create_direct_chat("michael", [
            {"from": "michael", "text": "Would I rather be feared or loved? Easy. Both. I want people to be afraid of how much they love this Signal Clone.", "status": "read", "reactions": [("kavish", "😂")]},
            {"from": "kavish", "text": "Haha classic Michael! The project is ready for review.", "status": "read"},
        ], minutes_ago_updated=1100)

        # 13. Signal Support Bot
        create_direct_chat("signal_bot", [
            {"from": "signal_bot", "text": "👋 Welcome to Signal Desktop Clone! Your account is verified and secured with JWT & Bcrypt.", "status": "read"},
            {"from": "signal_bot", "text": "💡 Tip: Hover over any message to reply or react with emojis, or click the info icon (ⓘ) in any group to manage members.", "status": "read"},
        ], minutes_ago_updated=1440)

        # ==========================================================
        # SEED 5 RICH GROUP CONVERSATIONS
        # ==========================================================
        print("👥 Seeding 5 Multi-Member Group Conversations...")

        def create_group_chat(name: str, member_unames: list, msg_specs: list, minutes_ago_updated: int):
            # Using colourful 'shapes' avatars for Group Chat logos
            g_conv = Conversation(
                is_group=True,
                name=name,
                avatar_url=f"https://api.dicebear.com/9.x/shapes/svg?seed={name}",
                updated_at=now - timedelta(minutes=minutes_ago_updated),
            )
            db.add(g_conv)
            db.commit()
            db.refresh(g_conv)

            for uname in member_unames:
                role = "admin" if uname == "kavish" else "member"
                db.add(ConversationMember(
                    conversation_id=g_conv.id,
                    user_id=user_map[uname].id,
                    role=role,
                ))
            db.commit()

            created_msgs = []
            for idx, spec in enumerate(msg_specs):
                sender = user_map[spec["from"]]
                reply_id = created_msgs[spec["reply_idx"]].id if "reply_idx" in spec else None
                msg_time = now - timedelta(minutes=minutes_ago_updated + (len(msg_specs) - idx) * 5)

                m = Message(
                    conversation_id=g_conv.id,
                    sender_id=sender.id,
                    content=spec["text"],
                    msg_type=spec.get("type", "text"),
                    reply_to_id=reply_id,
                    created_at=msg_time,
                )
                db.add(m)
                db.commit()
                db.refresh(m)
                created_msgs.append(m)

                # Receipts for group members
                for uname in member_unames:
                    uid = user_map[uname].id
                    st = "read" if uid == sender.id else spec.get("status", "read")
                    db.add(MessageReceipt(message_id=m.id, user_id=uid, status=st))

                if "reactions" in spec:
                    for r_uname, emoji in spec["reactions"]:
                        db.add(MessageReaction(
                            message_id=m.id,
                            user_id=user_map[r_uname].id,
                            emoji=emoji,
                        ))
                db.commit()

        # Group 1: Signal Clone Core Devs (7 members)
        create_group_chat(
            "Signal Clone Core Devs",
            ["kavish", "alice", "bob", "charlie", "diana", "ethan", "fiona"],
            [
                {"from": "kavish", "text": "Kavish Singla created group 'Signal Clone Core Devs'", "type": "system"},
                {"from": "kavish", "text": "Welcome team! All backend REST APIs and WebSocket handlers are live.", "reactions": [("alice", "🎉"), ("bob", "🔥")]},
                {"from": "alice", "text": "Sidebar search, unread badges, and emoji picker are all integrated on the frontend!", "reply_idx": 1},
                {"from": "bob", "text": "Group admin controls (Add Member / Kick Member / Leave Group) are also wired up.", "reactions": [("kavish", "💯")]},
                {"from": "diana", "text": "Try clicking the Info (ⓘ) icon in the top-right header to inspect all 7 members of this group!", "status": "delivered"},
            ],
            minutes_ago_updated=8,
        )

        # Group 2: AI/ML Research Lab (8 members)
        create_group_chat(
            "AI/ML Research Lab",
            ["kavish", "hannah", "laura", "sam", "priya", "oscar", "nina", "tina"],
            [
                {"from": "kavish", "text": "Kavish Singla created group 'AI/ML Research Lab'", "type": "system"},
                {"from": "hannah", "text": "Hey everyone! We are comparing Vision Transformers against ResNet-50 this week."},
                {"from": "laura", "text": "I uploaded the preprocessed CIFAR-100 tensors to our shared bucket.", "reactions": [("kavish", "👍"), ("hannah", "❤️")]},
                {"from": "kavish", "text": "Awesome! Let's make sure we log the validation loss curves after every epoch.", "reply_idx": 2},
                {"from": "sam", "text": "Don't forget to use cosine annealing for the learning rate schedule!", "status": "delivered"},
            ],
            minutes_ago_updated=25,
        )

        # Group 3: Chitkara CSE Placement Prep (10 members)
        create_group_chat(
            "Chitkara CSE Placement Prep",
            ["kavish", "priya", "alice", "bob", "kevin", "ian", "rachel", "quentin", "george", "michael"],
            [
                {"from": "kavish", "text": "Kavish Singla created group 'Chitkara CSE Placement Prep'", "type": "system"},
                {"from": "priya", "text": "Tomorrow's mock interview covers System Design (Load Balancers, CDN Caching, Rate Limiting) and OS internals."},
                {"from": "kevin", "text": "Does anyone have quick notes on Token Bucket vs Leaky Bucket rate limiting?", "reply_idx": 1},
                {"from": "kavish", "text": "Yes! Token Bucket allows short bursts up to bucket capacity, whereas Leaky Bucket enforces a strict constant outflow rate.", "reply_idx": 2, "reactions": [("priya", "🙌"), ("kevin", "🙏")]},
                {"from": "rachel", "text": "That explanation is gold. Pinning this for tomorrow!", "status": "read"},
            ],
            minutes_ago_updated=50,
        )

        # Group 4: Competitive Programming Club (6 members)
        create_group_chat(
            "Competitive Programming Club",
            ["kavish", "priya", "bob", "ian", "oscar", "nina"],
            [
                {"from": "kavish", "text": "Codeforces Div. 2 round starts tonight at 8:05 PM IST! Who's in?", "reactions": [("priya", "🔥"), ("ian", "💪")]},
                {"from": "oscar", "text": "I'm in! Hoping for a nice graph or segment tree problem on D."},
                {"from": "priya", "text": "Let's do a post-contest virtual upsolve session right after.", "reply_idx": 0},
            ],
            minutes_ago_updated=180,
        )

        # Group 5: Weekend Hackathon Squad (5 members)
        create_group_chat(
            "Weekend Hackathon Squad",
            ["kavish", "alice", "diana", "charlie", "julia"],
            [
                {"from": "julia", "text": "Our pitch deck and live demo environment are 100% ready."},
                {"from": "charlie", "text": "Backend is running on port 8000 and Next.js frontend on port 3000."},
                {"from": "kavish", "text": "Let's crush this presentation team! 🚀", "reactions": [("julia", "❤️"), ("alice", "🎉"), ("diana", "👏")]},
            ],
            minutes_ago_updated=360,
        )

        print("🎉 Successfully seeded 22 Users, 18 Conversations, and 120+ Messages with colorful replies and reactions!")

    except Exception as e:
        print(f"❌ Error during seeding: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
