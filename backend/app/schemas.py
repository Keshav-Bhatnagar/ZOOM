from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, computed_field

from app.config import FRONTEND_URL


class UserOut(BaseModel):
    id: int
    name: str
    avatar_url: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class RecordingOut(BaseModel):
    id: int
    meeting_id: int
    filename: str
    file_url: str
    size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ParticipantOut(BaseModel):
    id: int
    meeting_id: int
    user_id: Optional[int] = None
    display_name: str
    role: str
    status: str = "admitted"
    is_muted: bool = False
    joined_at: datetime
    left_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class RecordingOut(BaseModel):
    id: int
    meeting_id: int
    filename: str
    file_url: str
    size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}


class MeetingCreateInstant(BaseModel):
    title: str = Field(default="Instant Meeting", min_length=1, max_length=200)
    description: Optional[str] = None
    duration_minutes: int = Field(default=30, ge=5, le=480)


class MeetingSchedule(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int = Field(default=30, ge=5, le=480)


class MeetingJoin(BaseModel):
    display_name: str = Field(default="Guest", min_length=1, max_length=100)


class ParticipantStartOut(ParticipantOut):
    host_token: Optional[str] = None


class ParticipantRename(BaseModel):
    display_name: str = Field(min_length=1, max_length=100)


class MeetingOut(BaseModel):
    id: int
    meeting_code: str
    title: str
    description: Optional[str] = None
    meeting_type: Literal["instant", "scheduled"]
    host_id: int
    scheduled_at: Optional[datetime] = None
    duration_minutes: int
    status: Literal["scheduled", "live", "ended"]
    created_at: datetime
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    host: Optional[UserOut] = None
    participants: list[ParticipantOut] = []

    @computed_field
    @property
    def invite_link(self) -> str:
        return f"{FRONTEND_URL}/meeting/{self.meeting_code}"

    model_config = {"from_attributes": True}


class MeetingHostOut(MeetingOut):
    host_token: Optional[str] = None


class RecordingOut(BaseModel):
    id: int
    meeting_id: int
    filename: str
    file_url: str
    size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}
