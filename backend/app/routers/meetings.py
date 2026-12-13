from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, Header, UploadFile, status
from sqlalchemy.orm import Session

from app import crud
from app.config import RECORDINGS_DIR
from app.database import get_db
from app.models import Participant, Recording, User
from app.routers.auth import optional_account
from app.schemas import (
    MeetingCreateInstant,
    MeetingHostOut,
    MeetingJoin,
    MeetingOut,
    MeetingSchedule,
    ParticipantOut,
    ParticipantRename,
    ParticipantStartOut,
    RecordingOut,
)

router = APIRouter(prefix="/api/meetings", tags=["meetings"])
recording_router = APIRouter(prefix="/api/meetings", tags=["recordings"])


@router.post("/instant", response_model=MeetingHostOut, status_code=status.HTTP_201_CREATED)
def create_instant_meeting(
    payload: MeetingCreateInstant,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
):
    """Create an instant meeting (status='live') and return meeting_code + invite_link."""
    meeting, host_token = crud.create_instant_meeting(db, payload, account)
    return MeetingHostOut.model_validate(meeting).model_copy(update={"host_token": host_token})


@router.post("/schedule", response_model=MeetingHostOut, status_code=status.HTTP_201_CREATED)
def schedule_meeting(
    payload: MeetingSchedule,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
):
    """Schedule a future meeting with title, description, scheduled_at, and duration_minutes."""
    meeting, host_token = crud.schedule_meeting(db, payload, account)
    return MeetingHostOut.model_validate(meeting).model_copy(update={"host_token": host_token})


@router.get("/upcoming", response_model=list[MeetingOut])
def get_upcoming_meetings(db: Session = Depends(get_db), account: User | None = Depends(optional_account)):
    """List scheduled meetings in the future, sorted by scheduled_at ascending."""
    return crud.list_upcoming_meetings(db, account)


@router.get("/recent", response_model=list[MeetingOut])
def get_recent_meetings(db: Session = Depends(get_db), account: User | None = Depends(optional_account)):
    """List past (ended) meetings, newest first."""
    return crud.list_recent_meetings(db, account)


@router.post("/personal", response_model=MeetingOut)
def personal_room(db: Session = Depends(get_db), account: User | None = Depends(optional_account)):
    if account:
        return crud.account_personal_room(db, account)
    return crud.get_meeting_by_code(db, crud.PERSONAL_MEETING_CODE)


@router.get("/{code}", response_model=MeetingOut)
def get_meeting(code: str, db: Session = Depends(get_db)):
    """Validate that a meeting exists and return its details (404 if not)."""
    return crud.get_meeting_by_code(db, code)


@router.post("/{code}/join", response_model=ParticipantOut, status_code=status.HTTP_201_CREATED)
def join_meeting(
    code: str,
    payload: MeetingJoin,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
):
    """Join a meeting by code and add a participant row."""
    return crud.join_meeting(db, code, payload.display_name, account)


@router.post("/{code}/start", response_model=ParticipantStartOut)
def start_meeting(
    code: str,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    participant, host_token = crud.start_meeting_as_host(db, code, account, x_host_token)
    return ParticipantStartOut.model_validate(participant).model_copy(update={"host_token": host_token})


@router.get("/{code}/participants", response_model=list[ParticipantOut])
def get_participants(code: str, db: Session = Depends(get_db)):
    """List all participants for a meeting (404 if meeting not found)."""
    return crud.list_participants(db, code)


@router.patch("/{code}/mute-all", response_model=list[ParticipantOut])
def mute_all(
    code: str,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    """Host control: mute all non-host participants."""
    crud.require_meeting_owner(db, crud.get_meeting_by_code(db, code), account, x_host_token)
    return crud.mute_all_participants(db, code)


@router.delete("/{code}/participants/{participant_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_participant(
    code: str,
    participant_id: int,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    """Host control: remove a participant from the meeting."""
    crud.require_meeting_owner(db, crud.get_meeting_by_code(db, code), account, x_host_token)
    crud.remove_participant(db, code, participant_id)


@router.patch("/{code}/participants/{participant_id}/admit", response_model=ParticipantOut)
def admit_participant(
    code: str,
    participant_id: int,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    """Host control: admit a waiting participant into the meeting."""
    crud.require_meeting_owner(db, crud.get_meeting_by_code(db, code), account, x_host_token)
    return crud.admit_participant(db, code, participant_id)


@router.patch("/{code}/participants/{participant_id}/rename", response_model=ParticipantOut)
def rename_participant(
    code: str,
    participant_id: int,
    payload: ParticipantRename,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    """Update a participant's display_name inside the meeting."""
    participant = db.get(Participant, participant_id)
    if participant and participant.role == "host":
        crud.require_meeting_owner(db, crud.get_meeting_by_code(db, code), account, x_host_token)
    return crud.rename_participant(db, code, participant_id, payload.display_name)


@router.post("/{code}/end", response_model=MeetingOut)
def end_meeting(
    code: str,
    db: Session = Depends(get_db),
    account: User | None = Depends(optional_account),
    x_host_token: str | None = Header(default=None),
):
    """Mark a meeting as ended."""
    crud.require_meeting_owner(db, crud.get_meeting_by_code(db, code), account, x_host_token)
    return crud.end_meeting(db, code)


@recording_router.post("/{code}/recordings", response_model=RecordingOut, status_code=status.HTTP_201_CREATED)
async def upload_recording(
    code: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Save a meeting recording (.webm) to disk and record metadata in SQLite."""
    meeting = crud.get_meeting_by_code(db, code)
    RECORDINGS_DIR.mkdir(parents=True, exist_ok=True)

    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"{meeting.meeting_code}_{ts}.webm"
    dest = RECORDINGS_DIR / filename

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


@recording_router.get("/{code}/recordings", response_model=list[RecordingOut])
def list_recordings(code: str, db: Session = Depends(get_db)):
    """List all recordings for a meeting."""
    meeting = crud.get_meeting_by_code(db, code)
    return (
        db.query(Recording)
        .filter(Recording.meeting_id == meeting.id)
        .order_by(Recording.created_at.desc())
        .all()
    )
