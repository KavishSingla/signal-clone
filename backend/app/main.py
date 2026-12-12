from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.database import engine, Base
from app.routers import auth, contacts, conversations, messages, websocket, groups, bonus

# Create DB tables on initialization (if not using migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend service backing the Signal Messenger Clone",
    version="1.0.0"
)

# Handle Cross-Origin Resource Sharing (CORS) for local Next.js frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure attachment uploads folder exists and serve it statically
UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Mount API Routers
app.include_router(auth.router)
app.include_router(contacts.router)
app.include_router(conversations.router)
app.include_router(messages.router)
app.include_router(groups.router)
app.include_router(bonus.router)
# WebSocket routing
app.include_router(websocket.router)

@app.get("/")
def read_root():
    return {"status": "online", "message": "Welcome to the Signal Messenger Clone API. Ready for client handshakes."}
