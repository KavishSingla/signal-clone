# 💬 Signal Messenger Clone — Full-Stack Real-Time Chat Application

A production-grade, full-stack clone of **Signal Desktop** built with **Next.js (TypeScript & Tailwind CSS)** on the frontend and **FastAPI (Python, SQLAlchemy & WebSockets)** on the backend. 

The application features real-time bi-directional messaging, live typing indicators, read/delivery receipts (`✓` / `✓✓`), nested quoted replies, emoji reactions, multi-member group administration, disappearing message timers, and file/image attachments.

---

## 🌐 Live Demo & Evaluator Login Credentials

The database is **pre-seeded with 22 users, 18 active conversations (13 Direct + 5 Group Chats), and 120+ messages** so the application can be evaluated immediately without manual setup.

### 🔑 Primary Evaluator Accounts

| Role / Persona | Username | Phone Number | Password | Mock OTP (If Registering) |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Demo Account (Group Admin)** | `kavish` | `+919876543210` | `password123` | `123456` |
| **Secondary Test User (Frontend Lead)** | `alice` | `+919876543211` | `password123` | `123456` |
| **Tertiary Test User (Backend Lead)** | `bob` | `+919876543212` | `password123` | `123456` |
| **Test User (Security Lead)** | `ethan` | `+919876543215` | `password123` | `123456` |
| **Test User (Competitive Programmer)** | `priya` | `+919876543226` | `password123` | `123456` |

> 💡 **How to Test Real-Time WebSockets Live:**
> 1. Open the application in a standard browser window and log in as **`kavish`** (`password123`).
> 2. Open an **Incognito / Private window** side-by-side and log in as **`alice`** (`password123`).
> 3. Send messages, trigger typing indicators, reply to messages, or react with emojis (`❤️`, `👍`, `🔥`) and watch them synchronize across both windows in real time!

*(All 22 seeded users—including `charlie`, `diana`, `fiona`, `george`, `hannah`, `ian`, `julia`, `kevin`, `laura`, `michael`, `nina`, `oscar`, `quentin`, `rachel`, `sam`, `tina`, and `signal_bot`—share the password **`password123`**).*

---

## 🛠️ Tech Stack

### **Frontend**
* **Framework:** Next.js (App Router), React 18, TypeScript
* **Styling & UI:** Tailwind CSS (Signal Dark/Light aesthetic), Lucide React Icons, Framer Motion
* **State & Networking:** React Context API (`AuthContext`), Custom WebSocket Hook (`useWebSocket`) with auto-reconnection, Axios with JWT Interceptors

### **Backend**
* **Framework:** FastAPI (Python 3.11+), Uvicorn ASGI Server
* **Real-Time Protocol:** Native FastAPI WebSockets (`ConnectionManager` supporting multi-tab concurrent sessions per user)
* **Database & ORM:** SQLite (configured with Write-Ahead Logging `WAL` mode for concurrency) + SQLAlchemy 2.0 ORM
* **Authentication & Security:** JWT Bearer Tokens (`python-jose`), Bcrypt Password Hashing (`passlib`), Pydantic v2 Data Validation

### **Deployment & Hosting**
* **Frontend Hosting:** Vercel
* **Backend & WebSocket Hosting:** Render (Web Service)

---

## 🏗️ Architecture Overview

The system follows a **decoupled client-server architecture** separating stateless REST operations from stateful real-time WebSocket streams:

```text
┌─────────────────────────────────────────────────────────────┐
│                   Next.js Frontend (Vercel)                 │
│  ┌──────────────┐   ┌────────────────┐   ┌───────────────┐  │
│  │ AuthContext  │   │ Axios REST API │   │ useWebSocket  │  │
│  │ (JWT Store)  │   │    Client      │   │  Custom Hook  │  │
│  └──────────────┘   └───────┬────────┘   └───────┬───────┘  │
└─────────────────────────────┼────────────────────┼──────────┘
                              │ HTTPS (REST)       │ WSS (WebSockets)
                              ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│                  FastAPI Backend (Render)                   │
│  ┌──────────────────────────┐   ┌────────────────────────┐  │
│  │   REST API Routers       │   │  WebSocket Connection  │  │
│  │ /auth, /conversations,   │   │        Manager         │  │
│  │ /messages, /groups, etc. │   │ (Broadcasts & Presence)│  │
│  └────────────┬─────────────┘   └───────────┬────────────┘  │
│               └──────────────┬──────────────┘               │
│                              ▼                              │
│               ┌─────────────────────────────┐               │
│               │  SQLAlchemy 2.0 ORM Layer   │               │
│               └──────────────┬──────────────┘               │
│                              ▼                              │
│               ┌─────────────────────────────┐               │
│               │  SQLite Database (WAL Mode) │               │
│               └─────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

1. **REST Layer:** Handles user authentication, initial conversation list hydration, message history pagination, group creation, member management, and multipart file uploads.
2. **WebSocket Layer (`/ws?token=<jwt>`):** Authenticates the user during the handshake and maintains an in-memory map of active socket connections (`user_id -> List[WebSocket]`). Whenever a message, reaction, or read receipt occurs, the backend persists the state in SQLite and immediately broadcasts the event payload to all online members of that conversation.

---

## 🗄️ Database Schema (ER Overview)

The relational database is normalized across **7 core tables** with cascading foreign-key constraints:

1. **`users`**
   * `id` (PK), `username` (Unique), `phone` (Unique), `display_name`, `password_hash`, `avatar_url`, `status` (`online`/`offline`/`away`), `last_seen`, `created_at`
2. **`user_contacts`** *(Many-to-Many Self-Referential Association Table)*
   * `user_id` (FK -> `users.id`), `contact_id` (FK -> `users.id`), `nickname`
3. **`conversations`**
   * `id` (PK), `name` (Nullable for 1-on-1, populated for Groups), `is_group` (Boolean), `avatar_url`, `disappearing_timer` (Integer seconds, default `0`), `created_at`, `updated_at`
4. **`conversation_members`**
   * `id` (PK), `conversation_id` (FK -> `conversations.id`), `user_id` (FK -> `users.id`), `role` (`admin` / `member`), `joined_at`
5. **`messages`**
   * `id` (PK), `conversation_id` (FK -> `conversations.id`), `sender_id` (FK -> `users.id`), `content`, `msg_type` (`text` / `image` / `file` / `system`), `attachment_url`, `reply_to_id` (Self-FK -> `messages.id`), `is_disappearing` (Boolean), `disappearing_timer`, `expires_at`, `created_at`
6. **`message_receipts`**
   * `id` (PK), `message_id` (FK -> `messages.id`), `user_id` (FK -> `users.id`), `status` (`sent` / `delivered` / `read`), `updated_at`
7. **`message_reactions`**
   * `id` (PK), `message_id` (FK -> `messages.id`), `user_id` (FK -> `users.id`), `emoji` (String), `created_at`

---

## 📡 API & WebSocket Documentation

Once the backend is running, interactive **Swagger UI documentation** is automatically available at:
👉 **`http://127.0.0.1:8000/docs`**

### **Core REST Endpoints**

| Category | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/auth/register` | Register a new user account & receive JWT |
| **Auth** | `POST` | `/auth/login` | Authenticate via username/phone + password |
| **Auth** | `POST` | `/auth/verify-otp` | Verify mock OTP (`123456`) for phone verification |
| **Auth** | `GET` | `/auth/me` | Retrieve current logged-in user profile |
| **Contacts** | `GET` | `/contacts/` | List saved contacts for the current user |
| **Contacts** | `POST` | `/contacts/add` | Add a contact & auto-initialize a 1-on-1 chat |
| **Contacts** | `GET` | `/contacts/search?q=` | Global search across all users by username/phone |
| **Conversations** | `GET` | `/conversations/` | List all user conversations with unread counts & last message |
| **Conversations** | `POST` | `/conversations/` | Create or retrieve an existing 1-on-1 conversation |
| **Conversations** | `POST` | `/conversations/{id}/read` | Mark all unread messages in a conversation as `read` |
| **Conversations** | `DELETE` | `/conversations/{id}/messages` | Clear message history in a conversation |
| **Conversations** | `DELETE` | `/conversations/{id}` | Delete an entire conversation thread |
| **Messages** | `GET` | `/messages/{conv_id}` | Fetch message history (includes nested replies, reactions, receipts) |
| **Messages** | `POST` | `/messages/` | Send a message (supports `reply_to_id` & attachments) |
| **Messages** | `POST` | `/messages/{id}/reactions` | Toggle an emoji reaction on a specific message |
| **Groups** | `POST` | `/groups/` | Create a new multi-member group (Creator = `admin`) |
| **Groups** | `POST` | `/groups/{id}/members` | Add a new member to a group (Admin only) |
| **Groups** | `DELETE` | `/groups/{id}/members/{uid}` | Remove a member or leave a group |
| **Bonus** | `PUT` | `/conversations/{id}/disappearing` | Configure disappearing message timer for a chat |
| **Bonus** | `POST` | `/attachments/upload` | Upload image/document attachments (`multipart/form-data`) |

### **WebSocket Event Protocol (`WS /ws?token=<JWT>`)**

* **Client ➔ Server Payloads:**
  * `{"type": "message", "conversation_id": 1, "content": "Hello!", "reply_to_id": null}`
  * `{"type": "typing", "conversation_id": 1, "is_typing": true}`
  * `{"type": "read", "conversation_id": 1, "message_id": 42}`
  * `{"type": "reaction", "conversation_id": 1, "message_id": 42, "emoji": "❤️"}`
* **Server ➔ Client Broadcasts:**
  * `new_message` — Delivers full message object with sender info and nested `reply_to` preview.
  * `typing` — Notifies active chat members that a user is currently typing.
  * `receipt_update` — Upgrades message checkmarks from `sent` (`✓`) to `delivered`/`read` (`✓✓`).
  * `reaction_update` — Synchronizes added/removed emoji reactions in real time.
  * `presence` — Broadcasts user `online` / `offline` status changes.

---

## 🚀 Local Setup & Installation Instructions

Follow these steps to run the complete stack locally on Windows, macOS, or Linux.

### **Prerequisites**
* **Python 3.10+**
* **Node.js 18+** & **npm**

---

### **1. Clone the Repository**
```bash
git clone https://github.com/KavishSingla/signal-clone.git
cd signal-clone
```

---

### **2. Backend Setup (FastAPI + SQLite Seeder)**
Open a terminal in the project root and run:

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Seed the SQLite database with 22 users, 18 chats, and 120+ messages
python -m app.seed

# Start the FastAPI server on port 8000
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
*The backend API will be live at `http://127.0.0.1:8000` and Swagger docs at `http://127.0.0.1:8000/docs`.*

---

### **3. Frontend Setup (Next.js)**
Open a **second terminal** in the project root and run:

```bash
cd frontend

# Install Node dependencies
npm install

# (Optional) Create .env.local if not present
# NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
# NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000

# Start the Next.js development server
npm run dev
```
*Open **`http://localhost:3000`** in your browser and log in with username **`kavish`** and password **`password123`**!*

---

## 🧠 Design Decisions & Assumptions Made

1. **Mock OTP Verification (`123456`):**
   * Real SMS gateways (like Twilio) require paid API keys and verified phone numbers. To allow evaluators to register any phone number seamlessly without external SMS costs, phone verification uses a deterministic mock OTP code **`123456`**.
2. **Simulated End-to-End Encryption (E2EE) UX Indicators:**
   * While authentication uses production-grade **Bcrypt** hashing and **HS256 JWTs**, message payloads are stored as readable text in SQLite so that server-side search, seeding, and multi-device history hydration work seamlessly for evaluation.
3. **SQLite with Write-Ahead Logging (`WAL` Mode):**
   * SQLite was chosen for zero-config portability. To prevent `OperationalError: database is locked` during concurrent WebSocket writes and REST reads, the engine automatically enables `PRAGMA journal_mode=WAL;` and a `30000ms` busy timeout on connection initialization.
4. **Auto-Seeding on Cloud Deployment:**
   * Free-tier cloud containers (such as Render) use ephemeral filesystems that reset after periods of inactivity. Including `python -m app.seed` in the build/startup pipeline guarantees that evaluators always encounter a rich, populated database with 22 users and 18 conversations whenever the instance spins up.
5. **External Illustrated Avatars (DiceBear v9):**
   * User and group avatars leverage DiceBear's v9 SVG API (`avataaars`, `bottts-neutral`, and `shapes`) seeded deterministically by username so every profile displays a distinct, colorful illustration without requiring heavy static image blobs in git.

---

## 👤 Author
**Kavish Singla**  
B.E. CSE (AI/ML) — Chitkara University
