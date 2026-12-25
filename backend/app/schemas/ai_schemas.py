from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessageIn] = Field(default_factory=list, max_length=16)
    session_id: int | None = None


class AIChatResponse(BaseModel):
    reply: str
    model: str
    sources: list[str] = Field(default_factory=list)
    follow_ups: list[str] = Field(default_factory=list)
    session_id: int
    title: str
    description: str = ""


class AIStatusResponse(BaseModel):
    available: bool
    model: str
    model_installed: bool
    base_url: str
    message: str


class AIChatUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=300)


class AIChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    model: str | None = None
    sources: list[str] = Field(default_factory=list)
    follow_ups: list[str] = Field(default_factory=list)
    created_at: datetime


class AIChatSessionSummary(BaseModel):
    id: int
    title: str
    description: str = ""
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class AIChatSessionDetail(BaseModel):
    id: int
    title: str
    description: str = ""
    created_at: datetime
    updated_at: datetime
    messages: list[AIChatMessageOut] = Field(default_factory=list)
