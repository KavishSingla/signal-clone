# Secure Messaging Platform (Signal Clone)

A high-fidelity, production-grade secure messaging web application designed to replicate the UI, UX, and core real-time messaging workflows of **Signal Messenger**. This project features a modern decoupled architecture built with Next.js (TypeScript + Tailwind CSS) on the frontend, and FastAPI (Python) on the backend with a fully normalized SQLite database.

---

## 🚀 Features

### 1. Authentication & Session Security
- **Secure Registration:** Users register via phone number and username.
- **Mock OTP Flow:** Verification code is simulated using a fixed code: `123456`.
- **Session Persistence:** Persistent JSON Web Token (JWT) storage utilizing Axios request interceptors.
- **Dynamic Avatar Generation:** Automatic profile avatar rendering utilizing Dicebear's modern SVG API.
- **Route Guarding:** Automatic protected route redirection between public auth screens and private chat areas.

### 2. Contacts & Conversation sidebar
- **Signal Multi-pane Sidebar:** Split vertical left-navigation bar and conversational sidebar list matching Signal Desktop.
- **Global User Search:** Direct, query-debounced API searching to locate users by display name, username, or phone number.
- **Interactive Conversational Threads:** Renders recent conversations sorted by active timestamps, displaying truncated last-message snippets and real-time online presence indicators.
- **Signal Blue Badge Counters:** Dynamic unread notification trackers calculated atomically per conversation.

### 3. One-to-One Messaging
- **Real-Time WebSockets:** Synchronized message exchange backed by FastAPI's WebSocket framework.
- **Receipt States:** Graphical delivery checkmarks supporting **Sent** (✓), **Delivered** (✓✓), and **Read** (blue ✓✓) states.
- **Typing Indicators:** Interactive real-time typing indicators ("*User is typing...*") with user-focused debouncing.
- **Thread History:** Restful chronological message history retrieving up to 50 items with infinite pagination support.

### 4. Group Messaging
- **Group Creation:** Custom group name and avatar setups with multi-member selection.
- **Role Permissions:** Supports "Admin" (creator) and "Member" roles.
- **Membership Administration:** Admins can dynamically add contacts or kick members.
- **System Events:** Clear, readable log indicators (e.g., *"Kavish created group 'Study Group'"*, *"Alice left the group"*).

### 5. Bonus & Polished Items
- **Disappearing Messages:** Customizable timer configuration (e.g., 5 seconds, 1 day, or Off) updating group threads.
- **Emoji Reactions:** Interactive emoji reaction bindings (👍, ❤️, etc.) saved directly to SQLite.
- **Media Attachments:** Restful file upload pipeline with secure local storage directories.

---

## 🛠️ Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Axios, Lucide Icons, Framer Motion.
- **Backend:** Python, FastAPI, SQLAlchemy, Uvicorn, Passlib (Bcrypt), PyJWT (jose), WebSockets.
- **Database:** SQLite (Relational, Normalized).

---

## 🗄️ Database Architecture

The SQLite relational database schema utilizes normalized mappings with indexes:

```text
  +------------------+
  |      users       |
  +------------------+
  | PK id (Int)      |<--+
  |    username      |   |
  |    phone         |   |
  |    display_name  |   |
  |    avatar_url    |   |
  |    status        |   | (Sender / Creator / Member)
  |    last_seen     |   |
  +------------------+   |
           |             |
           +-------------+----------+
           |                        |
           v                        v
    +--------------+     +--------------------+
    |   contacts   |     |conversation_members|
    +--------------+     +--------------------+
    | PK user_id   |     | PK id              |
    | PK contact_id|     | FK conversation_id |
    |    created_at|     | FK user_id         |
    +--------------+     |    role            |
                         +--------------------+
                                   ^
                                   |
                          +------------------+
                          |  conversations   |
                          +------------------+
                          | PK id (Int)      |
                          |    name          |
                          |    is_group      |
                          |    avatar_url    |
                          | disappearing_timer|
                          |    updated_at    |
                          +------------------+
                                   ^
                                   |
                          +------------------+
                          |     messages     |
                          +------------------+
                          | PK id (Int)      |
                          | FK conversation_id
                          | FK sender_id     |
                          |    content       |
                          |    msg_type      |  (text, attachment)
                          |    reply_to_id   |  (Self-referential)
                          |    created_at    |
                          +------------------+
                                   |
           +-----------------------+-----------------------+
           |                                               |
           v                                               v
+--------------------+                           +-------------------+
|  message_receipts  |                           | message_reactions |
+--------------------+                           +-------------------+
| PK id              |                           | PK id             |
| FK message_id      |                           | FK message_id     |
| FK user_id         |                           | FK user_id        |
|    status (read...) |                           |    emoji          |
|    updated_at      |                           +-------------------+
+--------------------+
