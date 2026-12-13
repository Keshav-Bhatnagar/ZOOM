import hashlib
import hmac
import random
import secrets
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app.models import AccountPersonalRoom, Meeting, MeetingHostToken, Participant, User
from app.room_state import manager
from app.schemas import MeetingCreateInstant, MeetingSchedule

PERSONAL_MEETING_CODE = "9238462779"


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def is_personal_meeting(db: Session, meeting: Meeting, user: User | None = None) -> bool:
    if meeting.meeting_code == PERSONAL_MEETING_CODE:
        return True
    if user is None:
        return False
    personal_room = db.get(AccountPersonalRoom, user.id)
    return bool(personal_room and personal_room.meeting_id == meeting.id)


def verify_host_token(db: Session, meeting_id: int, host_token: str | None) -> bool:
    """Return True when a stored MeetingHostToken exists and matches host_token."""
    if not host_token:
        return False
    record = db.get(MeetingHostToken, meeting_id)
    return bool(record and hmac.compare_digest(_hash_token(host_token), record.token_hash))


def issue_host_token(db: Session, meeting: Meeting) -> str:
    """Create or rotate a cryptographic host capability token for a demo meeting."""
    raw_token = secrets.token_urlsafe(32)
    digest = _hash_token(raw_token)
    record = db.get(MeetingHostToken, meeting.id)
    if record:
        record.token_hash = digest
    else:
        db.add(MeetingHostToken(meeting_id=meeting.id, token_hash=digest))
    return raw_token


def get_default_user(db: Session) -> User:
    """Return the seeded default user (Alex Johnson)."""
    user = db.query(User).order_by(User.id).first()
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


def list_upcoming_meetings(db: Session, account: User | None = None) -> list[Meeting]:
    """Return scheduled meetings in the future, sorted by scheduled_at ascending."""
    now = datetime.now(timezone.utc)
    return (
        db.query(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .filter(Meeting.host_id == (account or get_default_user(db)).id, Meeting.status == "scheduled", Meeting.scheduled_at >= now)
        .order_by(Meeting.scheduled_at.asc())
        .all()
    )


def list_recent_meetings(db: Session, account: User | None = None) -> list[Meeting]:
    """Return past (ended) meetings, newest first."""
    return (
        db.query(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .filter(Meeting.host_id == (account or get_default_user(db)).id, Meeting.status == "ended")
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


def rename_participant(
    db: Session, meeting_code: str, participant_id: int, display_name: str
) -> Participant:
    """Update a participant's display_name in a meeting."""
    clean_name = display_name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Display name cannot be empty")
    meeting = get_meeting_by_code(db, meeting_code)
    participant = (
        db.query(Participant)
        .filter(Participant.id == participant_id, Participant.meeting_id == meeting.id)
        .first()
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    participant.display_name = clean_name
    db.commit()
    db.refresh(participant)
    return participant


def create_instant_meeting(
    db: Session, payload: MeetingCreateInstant, account: User | None = None
) -> tuple[Meeting, str | None]:
    """Create an instant meeting with status='live' and add the host as a participant."""
    user = account or get_default_user(db)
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
    raw_host_token = issue_host_token(db, meeting) if account is None else None
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code), raw_host_token


def schedule_meeting(
    db: Session, payload: MeetingSchedule, account: User | None = None
) -> tuple[Meeting, str | None]:
    """Create a future scheduled meeting with status='scheduled'."""
    user = account or get_default_user(db)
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
    db.flush()
    raw_host_token = issue_host_token(db, meeting) if account is None else None
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code), raw_host_token


def join_meeting(db: Session, meeting_code: str, display_name: str, account: User | None = None) -> Participant:
    """Join through an invite as a guest, irrespective of the display name."""
    meeting = get_meeting_by_code(db, meeting_code)
    clean_name = account.name if account else display_name.strip()
    if meeting.status == "ended":
        raise HTTPException(status_code=400, detail="This meeting has already ended")
    now = datetime.now(timezone.utc)

    participant = Participant(
        meeting_id=meeting.id,
        user_id=account.id if account else None,
        display_name=clean_name,
        role="guest",
        status="waiting",
        joined_at=now,
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)
    return participant


def require_meeting_owner(
    db: Session,
    meeting: Meeting,
    account: User | None,
    host_token: str | None = None,
) -> User:
    if account is not None:
        if meeting.host_id != account.id:
            raise HTTPException(status_code=403, detail="Only the meeting host can perform this action")
        return account

    default_user = get_default_user(db)
    if meeting.host_id != default_user.id or not verify_host_token(db, meeting.id, host_token):
        raise HTTPException(status_code=403, detail="Only the meeting host can perform this action")
    return default_user


def account_personal_room(db: Session, account: User) -> Meeting:
    db.query(User).filter(User.id == account.id).update({User.name: User.name})
    room = db.get(AccountPersonalRoom, account.id)
    if room:
        meeting = db.get(Meeting, room.meeting_id)
        db.commit()
        return meeting
    meeting = Meeting(
        meeting_code=generate_unique_code(db), title="Personal Room", meeting_type="instant",
        host_id=account.id, status="scheduled",
    )
    db.add(meeting)
    db.flush()
    db.add(AccountPersonalRoom(user_id=account.id, meeting_id=meeting.id))
    db.commit()
    return meeting


def start_meeting_as_host(
    db: Session,
    meeting_code: str,
    account: User | None = None,
    host_token: str | None = None,
) -> tuple[Participant, str | None]:
    """Start or resume a room for an authenticated owner or valid demo host-token holder."""
    meeting = get_meeting_by_code(db, meeting_code)
    # Serialize starts on the meeting row before inspecting or inserting its host.
    db.query(Meeting).filter(Meeting.id == meeting.id).update({Meeting.status: Meeting.status})
    db.refresh(meeting)

    issued_token: str | None = None
    claimed_demo_token = False
    if account is not None:
        user = require_meeting_owner(db, meeting, account, host_token)
        is_personal = is_personal_meeting(db, meeting, user)
        if meeting.status == "ended" and not is_personal:
            raise HTTPException(status_code=400, detail="This meeting has already ended")
    else:
        user = get_default_user(db)
        if meeting.host_id != user.id:
            raise HTTPException(status_code=403, detail="Only the meeting host can perform this action")
        is_personal = is_personal_meeting(db, meeting, user)
        record = db.get(MeetingHostToken, meeting.id)
        if record is not None:
            if verify_host_token(db, meeting.id, host_token):
                if meeting.status == "ended" and not is_personal:
                    raise HTTPException(status_code=400, detail="This meeting has already ended")
                issued_token = host_token
            elif is_personal and not manager.is_host_active(meeting.meeting_code):
                issued_token = issue_host_token(db, meeting)
                claimed_demo_token = True
            else:
                raise HTTPException(status_code=403, detail="Only the meeting host can perform this action")
        else:
            if meeting.status == "ended" and not is_personal:
                raise HTTPException(status_code=400, detail="This meeting has already ended")
            if not is_personal and meeting.status != "scheduled":
                raise HTTPException(status_code=403, detail="Only the meeting host can perform this action")
            issued_token = issue_host_token(db, meeting)
            claimed_demo_token = True

    now = datetime.now(timezone.utc)
    if meeting.status != "live":
        if meeting.status == "ended" and is_personal:
            for prev in list(meeting.participants):
                db.delete(prev)
            db.flush()
        meeting.status = "live"
        meeting.started_at = now
        meeting.ended_at = None

    hosts = db.query(Participant).filter(
        Participant.meeting_id == meeting.id,
        Participant.role == "host",
        Participant.left_at.is_(None),
    ).order_by(Participant.id).all()
    if hosts:
        host = hosts[0]
        for duplicate in hosts[1:]:
            duplicate.role = "guest"
            duplicate.user_id = None
    else:
        host = Participant(
            meeting_id=meeting.id, user_id=user.id, display_name=user.name,
            role="host", status="admitted", joined_at=now,
        )
        db.add(host)
    db.commit()
    db.refresh(host)
    if claimed_demo_token:
        manager.mark_host_claimed(meeting.meeting_code)
    return host, issued_token


def end_meeting(db: Session, meeting_code: str) -> Meeting:
    """Mark a meeting as 'ended' and close out any active participants."""
    meeting = get_meeting_by_code(db, meeting_code)
    now = datetime.now(timezone.utc)
    meeting.status = "ended"
    meeting.ended_at = now
    for p in meeting.participants:
        if p.left_at is None:
            p.left_at = now
    if meeting.meeting_code == PERSONAL_MEETING_CODE:
        db.query(MeetingHostToken).filter(MeetingHostToken.meeting_id == meeting.id).delete()
        manager.clear_host_claim(meeting.meeting_code)
    db.commit()
    return get_meeting_by_code(db, meeting.meeting_code)
