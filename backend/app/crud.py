import random
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app.models import Meeting, Participant, User
from app.schemas import MeetingCreateInstant, MeetingSchedule

PERSONAL_MEETING_CODE = "9238462779"


def get_default_user(db: Session) -> User:
    """Return the seeded default user (Alex Johnson)."""
    user = db.query(User).first()
    if not user:
        raise HTTPException(status_code=500, detail="Default user not seeded")
    return user


def generate_unique_code(db: Session) -> str:
    """Generate a unique 10-digit Zoom-style numeric meeting code, retrying on collision."""
    for _ in range(20):
        first_digit = str(random.randint(1, 9))
        rest = "".join(str(random.randint(0, 9)) for _ in range(9))
        code = first_digit + rest
        if not db.query(Meeting.id).filter(Meeting.meeting_code == code).first():
            return code
    raise HTTPException(status_code=500, detail="Could not generate unique meeting code")


def get_meeting_by_code(db: Session, meeting_code: str) -> Meeting:
    """Fetch a meeting by its 10-11 digit code (ignoring dashes/spaces) or raise 404."""
    clean_code = meeting_code.replace("-", "").replace(" ", "")
    meeting = (
        db.query(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .filter(Meeting.meeting_code == clean_code)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


def list_upcoming_meetings(db: Session) -> list[Meeting]:
    """Return scheduled meetings in the future, sorted by scheduled_at ascending."""
    now = datetime.now(timezone.utc)
    return (
        db.query(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .filter(Meeting.status == "scheduled", Meeting.scheduled_at >= now)
        .order_by(Meeting.scheduled_at.asc())
        .all()
    )


def list_recent_meetings(db: Session) -> list[Meeting]:
    """Return past (ended) meetings, newest first."""
    return (
        db.query(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .filter(Meeting.status == "ended")
        .order_by(Meeting.ended_at.desc().nullslast(), Meeting.created_at.desc())
        .all()
    )


def list_participants(db: Session, meeting_code: str) -> list[Participant]:
    """Return all participants for a given meeting (404 if meeting does not exist)."""
    meeting = get_meeting_by_code(db, meeting_code)
    return meeting.participants


def mute_all_participants(db: Session, meeting_code: str) -> list[Participant]:
    """Mute all non-host participants in a meeting."""
    meeting = get_meeting_by_code(db, meeting_code)
    for p in meeting.participants:
        if p.role != "host":
            p.is_muted = True
    db.commit()
    return get_meeting_by_code(db, meeting_code).participants


def remove_participant(db: Session, meeting_code: str, participant_id: int) -> None:
    """Remove a participant from a meeting (404 if not found)."""
    meeting = get_meeting_by_code(db, meeting_code)
    participant = (
        db.query(Participant)
        .filter(Participant.id == participant_id, Participant.meeting_id == meeting.id)
        .first()
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    db.delete(participant)
    db.commit()


def admit_participant(db: Session, meeting_code: str, participant_id: int) -> Participant:
    """Admit a waiting participant into the meeting."""
    meeting = get_meeting_by_code(db, meeting_code)
    participant = (
        db.query(Participant)
        .filter(Participant.id == participant_id, Participant.meeting_id == meeting.id)
        .first()
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    participant.status = "admitted"
    db.commit()
    db.refresh(participant)
    return participant


def create_instant_meeting(db: Session, payload: MeetingCreateInstant) -> Meeting:
    """Create an instant meeting with status='live' and add the host as a participant."""
    user = get_default_user(db)
    now = datetime.now(timezone.utc)
    meeting = Meeting(
        meeting_code=generate_unique_code(db),
        title=payload.title,
        description=payload.description,
        meeting_type="instant",
        host_id=user.id,
        scheduled_at=None,
        duration_minutes=payload.duration_minutes,
        status="live",
        started_at=now,
    )
    db.add(meeting)
    db.flush()

    db.add(
        Participant(
            meeting_id=meeting.id,
            user_id=user.id,
            display_name=user.name,
            role="host",
            joined_at=now,
        )
    )
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code)


def schedule_meeting(db: Session, payload: MeetingSchedule) -> Meeting:
    """Create a future scheduled meeting with status='scheduled'."""
    user = get_default_user(db)
    meeting = Meeting(
        meeting_code=generate_unique_code(db),
        title=payload.title,
        description=payload.description,
        meeting_type="scheduled",
        host_id=user.id,
        scheduled_at=payload.scheduled_at,
        duration_minutes=payload.duration_minutes,
        status="scheduled",
    )
    db.add(meeting)
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code)


def join_meeting(db: Session, meeting_code: str, display_name: str) -> Participant:
    """Join a meeting; transitions 'scheduled' -> 'live' on first join and reopens PMI for host."""
    meeting = get_meeting_by_code(db, meeting_code)
    user = get_default_user(db)
    clean_name = display_name.strip()
    is_host = clean_name.lower() == user.name.lower()
    now = datetime.now(timezone.utc)

    if meeting.status == "ended":
        if meeting.meeting_code == PERSONAL_MEETING_CODE and is_host:
            db.query(Participant).filter(Participant.meeting_id == meeting.id).delete()
            meeting.status = "live"
            meeting.started_at = now
            meeting.ended_at = None
        else:
            raise HTTPException(status_code=400, detail="This meeting has already ended")
    elif meeting.status == "scheduled":
        meeting.status = "live"
        meeting.started_at = now

    participant = Participant(
        meeting_id=meeting.id,
        user_id=user.id if is_host else None,
        display_name=clean_name,
        role="host" if is_host else "guest",
        status="admitted" if is_host else "waiting",
        joined_at=now,
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)
    return participant


def end_meeting(db: Session, meeting_code: str) -> Meeting:
    """Mark a meeting as 'ended' and close out any active participants."""
    meeting = get_meeting_by_code(db, meeting_code)
    now = datetime.now(timezone.utc)
    meeting.status = "ended"
    meeting.ended_at = now
    for p in meeting.participants:
        if p.left_at is None:
            p.left_at = now
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code)
