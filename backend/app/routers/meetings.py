from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app import crud
from app.database import get_db
from app.models import Recording
from app.schemas import (
    MeetingCreateInstant,
    MeetingJoin,
    MeetingOut,
    MeetingSchedule,
    ParticipantOut,
    RecordingOut,
)

router = APIRouter(prefix="/api/meetings", tags=["meetings"])


@router.post("/instant", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
def create_instant_meeting(
    payload: MeetingCreateInstant,
    db: Session = Depends(get_db),
):
    """Create an instant meeting (status='live') and return meeting_code + invite_link."""
    return crud.create_instant_meeting(db, payload)


@router.post("/schedule", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
def schedule_meeting(
    payload: MeetingSchedule,
    db: Session = Depends(get_db),
):
    """Schedule a future meeting with title, description, scheduled_at, and duration_minutes."""
    return crud.schedule_meeting(db, payload)


@router.get("/upcoming", response_model=list[MeetingOut])
def get_upcoming_meetings(db: Session = Depends(get_db)):
    """List scheduled meetings in the future, sorted by scheduled_at ascending."""
    return crud.list_upcoming_meetings(db)


@router.get("/recent", response_model=list[MeetingOut])
def get_recent_meetings(db: Session = Depends(get_db)):
    """List past (ended) meetings, newest first."""
    return crud.list_recent_meetings(db)


@router.get("/{code}", response_model=MeetingOut)
def get_meeting(code: str, db: Session = Depends(get_db)):
    """Validate that a meeting exists and return its details (404 if not)."""
    return crud.get_meeting_by_code(db, code)


@router.post("/{code}/join", response_model=ParticipantOut, status_code=status.HTTP_201_CREATED)
def join_meeting(
    code: str,
    payload: MeetingJoin,
    db: Session = Depends(get_db),
):
    """Join a meeting by code and add a participant row."""
    return crud.join_meeting(db, code, payload.display_name)


@router.get("/{code}/participants", response_model=list[ParticipantOut])
def get_participants(code: str, db: Session = Depends(get_db)):
    """List all participants for a meeting (404 if meeting not found)."""
    return crud.list_participants(db, code)


@router.patch("/{code}/mute-all", response_model=list[ParticipantOut])
def mute_all(code: str, db: Session = Depends(get_db)):
    """Host control: mute all non-host participants."""
    return crud.mute_all_participants(db, code)


@router.delete("/{code}/participants/{participant_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_participant(code: str, participant_id: int, db: Session = Depends(get_db)):
    """Host control: remove a participant from the meeting."""
    crud.remove_participant(db, code, participant_id)


@router.patch("/{code}/participants/{participant_id}/admit", response_model=ParticipantOut)
def admit_participant(code: str, participant_id: int, db: Session = Depends(get_db)):
    """Host control: admit a waiting participant into the meeting."""
    return crud.admit_participant(db, code, participant_id)


@router.post("/{code}/end", response_model=MeetingOut)
def end_meeting(code: str, db: Session = Depends(get_db)):
    """Mark a meeting as ended."""
    return crud.end_meeting(db, code)


@router.post("/{code}/recordings", response_model=RecordingOut, status_code=status.HTTP_201_CREATED)
async def upload_recording(
    code: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Save a meeting recording (.webm) to disk and record metadata in SQLite."""
    meeting = crud.get_meeting_by_code(db, code)
    recordings_dir = Path("recordings")
    recordings_dir.mkdir(exist_ok=True)

    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"{meeting.meeting_code}_{ts}.webm"
    dest = recordings_dir / filename

    content = await file.read()
    dest.write_bytes(content)

    rec = Recording(
        meeting_id=meeting.id,
        filename=filename,
        file_url=f"/recordings/{filename}",
        size_bytes=len(content),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


@router.get("/{code}/recordings", response_model=list[RecordingOut])
def list_recordings(code: str, db: Session = Depends(get_db)):
    """List all recordings for a meeting."""
    meeting = crud.get_meeting_by_code(db, code)
    return (
        db.query(Recording)
        .filter(Recording.meeting_id == meeting.id)
        .order_by(Recording.created_at.desc())
        .all()
    )
