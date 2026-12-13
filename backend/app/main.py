from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import ALLOWED_ORIGINS, ENABLE_RECORDINGS, RECORDINGS_DIR
from app.database import Base, SessionLocal, engine
from app.routers import auth, meetings, ws
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Zoom Clone API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials="*" not in ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(meetings.router)
if ENABLE_RECORDINGS:
    RECORDINGS_DIR.mkdir(parents=True, exist_ok=True)
    app.mount("/recordings", StaticFiles(directory=str(RECORDINGS_DIR)), name="recordings")
    app.include_router(meetings.recording_router)
app.include_router(auth.router)
app.include_router(ws.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
