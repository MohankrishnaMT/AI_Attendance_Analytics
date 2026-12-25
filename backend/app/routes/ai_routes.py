"""FastAPI router for the read-only AI HR Assistant and database-saved chat history."""

import asyncio
import json
from datetime import datetime, timezone
from typing import Callable

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import AIChatMessage, AIChatSession, User
from ..schemas.ai_schemas import (
    AIChatMessageOut,
    AIChatRequest,
    AIChatResponse,
    AIChatSessionDetail,
    AIChatSessionSummary,
    AIChatUpdate,
    AIStatusResponse,
)
from ..services.ai_data_service import build_hr_context
from ..services.ai_service import OllamaUnavailableError, build_follow_ups, generate_chat_reply, get_ai_status, get_config


def _parse_json_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        data = json.loads(raw)
        return [str(x) for x in data] if isinstance(data, list) else []
    except (ValueError, TypeError):
        return []


def _get_owned_session(db: Session, chat_id: int, user: User) -> AIChatSession:
    session = db.scalar(
        select(AIChatSession).where(
            AIChatSession.id == chat_id,
            AIChatSession.user_id == user.id,
        )
    )
    if not session:
        raise HTTPException(404, "Saved chat not found")
    return session


def _message_out(m: AIChatMessage) -> AIChatMessageOut:
    return AIChatMessageOut(
        id=m.id,
        role=m.role,
        content=m.content,
        model=m.model,
        sources=_parse_json_list(m.sources),
        follow_ups=_parse_json_list(m.follow_ups),
        created_at=m.created_at,
    )


def create_ai_router(auth_user_dep: Callable) -> APIRouter:
    router = APIRouter(prefix="/api/ai", tags=["AI HR Assistant"])

    @router.get("/status", response_model=AIStatusResponse)
    async def ai_status(user: User = Depends(auth_user_dep)):
        return await asyncio.to_thread(get_ai_status)

    @router.get("/chats", response_model=list[AIChatSessionSummary])
    def list_ai_chats(
        db: Session = Depends(get_db),
        user: User = Depends(auth_user_dep),
    ):
        stmt = (
            select(AIChatSession, func.count(AIChatMessage.id).label("msg_count"))
            .outerjoin(AIChatMessage, AIChatMessage.session_id == AIChatSession.id)
            .where(AIChatSession.user_id == user.id)
            .group_by(AIChatSession.id)
            .order_by(AIChatSession.updated_at.desc(), AIChatSession.id.desc())
        )
        return [
            AIChatSessionSummary(
                id=s.id,
                title=s.title,
                description=s.description or "",
                message_count=count,
                created_at=s.created_at,
                updated_at=s.updated_at,
            )
            for s, count in db.execute(stmt).all()
        ]

    @router.get("/chats/{chat_id}", response_model=AIChatSessionDetail)
    def get_ai_chat(
        chat_id: int,
        db: Session = Depends(get_db),
        user: User = Depends(auth_user_dep),
    ):
        session = _get_owned_session(db, chat_id, user)
        return AIChatSessionDetail(
            id=session.id,
            title=session.title,
            description=session.description or "",
            created_at=session.created_at,
            updated_at=session.updated_at,
            messages=[_message_out(m) for m in session.messages],
        )

    @router.patch("/chats/{chat_id}", response_model=AIChatSessionSummary)
    def update_ai_chat(
        chat_id: int,
        body: AIChatUpdate,
        db: Session = Depends(get_db),
        user: User = Depends(auth_user_dep),
    ):
        session = _get_owned_session(db, chat_id, user)
        values = body.model_dump(exclude_unset=True)
        if "title" in values:
            cleaned_title = (values["title"] or "").strip()
            if not cleaned_title:
                raise HTTPException(422, "Chat title cannot be empty")
            session.title = cleaned_title[:120]
        if "description" in values:
            session.description = (values["description"] or "").strip()[:300]
        session.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(session)
        msg_count = db.scalar(
            select(func.count(AIChatMessage.id)).where(AIChatMessage.session_id == session.id)
        ) or 0
        return AIChatSessionSummary(
            id=session.id,
            title=session.title,
            description=session.description or "",
            message_count=msg_count,
            created_at=session.created_at,
            updated_at=session.updated_at,
        )

    @router.delete("/chats/{chat_id}")
    def delete_ai_chat(
        chat_id: int,
        db: Session = Depends(get_db),
        user: User = Depends(auth_user_dep),
    ):
        session = _get_owned_session(db, chat_id, user)
        db.delete(session)
        db.commit()
        return {"ok": True}

    @router.post("/chat", response_model=AIChatResponse)
    async def ai_chat(
        body: AIChatRequest,
        db: Session = Depends(get_db),
        user: User = Depends(auth_user_dep),
    ):
        message = body.message.strip()
        if not message:
            raise HTTPException(422, "Message cannot be empty")

        session: AIChatSession | None = None
        if body.session_id is not None:
            session = _get_owned_session(db, body.session_id, user)

        context, sources = build_hr_context(db, user)
        _, model, _ = get_config()
        try:
            reply = await asyncio.to_thread(generate_chat_reply, message, body.history, context)
        except OllamaUnavailableError as exc:
            raise HTTPException(503, str(exc))

        now = datetime.now(timezone.utc)
        follow_ups = build_follow_ups(message)
        if session is None:
            session = AIChatSession(
                user_id=user.id,
                title=message[:80],
                description="",
                created_at=now,
                updated_at=now,
            )
            db.add(session)
            db.flush()
        else:
            session.updated_at = now

        db.add(AIChatMessage(
            session_id=session.id,
            role="user",
            content=message,
            created_at=now,
        ))
        db.add(AIChatMessage(
            session_id=session.id,
            role="assistant",
            content=reply,
            model=model,
            sources=json.dumps(sources),
            follow_ups=json.dumps(follow_ups),
            created_at=now,
        ))
        db.commit()
        db.refresh(session)

        return AIChatResponse(
            reply=reply,
            model=model,
            sources=sources,
            follow_ups=follow_ups,
            session_id=session.id,
            title=session.title,
            description=session.description or "",
        )

    return router
