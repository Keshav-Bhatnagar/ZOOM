from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app import crud
from app.database import get_db
from app.schemas import (
    MeetingCreateInstant,
    MeetingJoin,
    MeetingOut,
    MeetingSchedule,
    ParticipantOut,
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


@router.post("/{code}/end", response_model=MeetingOut)
def end_meeting(code: str, db: Session = Depends(get_db)):
    """Mark a meeting as ended."""
    return crud.end_meeting(db, code)
