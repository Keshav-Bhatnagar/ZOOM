from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import Meeting, Participant, User


def seed_database(db: Session) -> None:
    """Seed initial data on startup if the database is empty."""
    if db.query(User).first() is not None:
        return

    now = datetime.now(timezone.utc)

    default_user = User(
        name="Alex Johnson",
        email="alex.johnson@zoomclone.local",
        avatar_url=None,
    )
    db.add(default_user)
    db.flush()

    # 4 upcoming scheduled meetings
    upcoming_specs = [
        ("Weekly Product Sync", "Roadmap & sprint review", 2, 45),
        ("Design Critique", "Reviewing new dashboard mockups", 5, 30),
        ("Backend Architecture Q&A", "SQLite & FastAPI scaling discussion", 24, 60),
        ("Client Onboarding Call", "Walkthrough for new enterprise account", 48, 30),
    ]
    for idx, (title, desc, hours_ahead, duration) in enumerate(upcoming_specs, start=1):
        db.add(
            Meeting(
                meeting_code=f"810000000{idx}1",
                title=title,
                description=desc,
                meeting_type="scheduled",
                host_id=default_user.id,
                scheduled_at=now + timedelta(hours=hours_ahead),
                duration_minutes=duration,
                status="scheduled",
            )
        )

    # 5 ended meetings with participants and started_at / ended_at
    ended_specs = [
        ("Morning Standup", "Daily 15-min check-in", 3, 15, ["Priya Patel", "Sam Lee"]),
        ("API Contract Review", "Finalizing Pydantic schemas", 18, 45, ["Jordan Kim"]),
        ("Bug Triage", "Clearing P1 issues", 30, 30, ["Priya Patel", "Maya Chen", "Sam Lee"]),
        ("1:1 Check-in", "Weekly sync", 52, 30, ["Jordan Kim"]),
        ("Release Retro", "v1.0 post-mortem", 72, 60, ["Maya Chen", "Sam Lee"]),
    ]
    for idx, (title, desc, hours_ago, duration, guest_names) in enumerate(ended_specs, start=1):
        started = now - timedelta(hours=hours_ago)
        ended = started + timedelta(minutes=duration)
        meeting = Meeting(
            meeting_code=f"820000000{idx}2",
            title=title,
            description=desc,
            meeting_type="scheduled",
            host_id=default_user.id,
            scheduled_at=started,
            duration_minutes=duration,
            status="ended",
            started_at=started,
            ended_at=ended,
        )
        db.add(meeting)
        db.flush()

        db.add(
            Participant(
                meeting_id=meeting.id,
                user_id=default_user.id,
                display_name=default_user.name,
                role="host",
                joined_at=started,
                left_at=ended,
            )
        )
        for guest in guest_names:
            db.add(
                Participant(
                    meeting_id=meeting.id,
                    user_id=None,
                    display_name=guest,
                    role="guest",
                    joined_at=started + timedelta(minutes=1),
                    left_at=ended,
                )
            )

    # 1 live instant meeting (Personal Meeting ID)
    live_started = now - timedelta(minutes=10)
    live_meeting = Meeting(
        meeting_code="9238462779",
        title="Alex Johnson's Personal Meeting Room",
        description="Quick live ad-hoc discussion",
        meeting_type="instant",
        host_id=default_user.id,
        scheduled_at=None,
        duration_minutes=30,
        status="live",
        started_at=live_started,
    )
    db.add(live_meeting)
    db.flush()

    db.add(
        Participant(
            meeting_id=live_meeting.id,
            user_id=default_user.id,
            display_name=default_user.name,
            role="host",
            joined_at=live_started,
        )
    )

    db.commit()
