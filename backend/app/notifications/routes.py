from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.auth.security import get_current_user
from app.config import settings
from app.database.session import get_db
from app.models.all_models import (
    Notification,
    NotificationChannel,
    NotificationStatus,
    User,
)
from app.notifications.service import connection_manager, get_or_create_preferences
from app.schemas.all_schemas import (
    NotificationPreferenceResponse,
    NotificationPreferenceUpdate,
    NotificationResponse,
)

router = APIRouter()


@router.get("/", response_model=List[NotificationResponse])
async def list_my_notifications(
    unread_only: bool = False,
    channel: Optional[str] = Query(default="in_app", pattern="^(all|in_app|email|sms)$"),
    appointment_id: Optional[str] = None,
    limit: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
    )
    if channel and channel != "all":
        stmt = stmt.filter(Notification.channel == NotificationChannel(channel))
    if appointment_id:
        stmt = stmt.filter(Notification.appointment_id == appointment_id)
    if unread_only:
        stmt = stmt.filter(Notification.status != NotificationStatus.READ)

    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/preferences", response_model=NotificationPreferenceResponse)
async def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = await get_or_create_preferences(db, current_user.id)
    await db.commit()
    await db.refresh(prefs)
    return prefs


@router.put("/preferences", response_model=NotificationPreferenceResponse)
async def update_notification_preferences(
    pref_in: NotificationPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = await get_or_create_preferences(db, current_user.id)
    for key, value in pref_in.model_dump(exclude_unset=True).items():
        setattr(prefs, key, value)
    await db.commit()
    await db.refresh(prefs)
    return prefs


@router.post("/read-all")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Notification).filter(
            Notification.user_id == current_user.id,
            Notification.channel == NotificationChannel.IN_APP,
            Notification.status != NotificationStatus.READ,
        )
    )
    now = datetime.utcnow()
    updated = 0
    for notif in res.scalars().all():
        notif.status = NotificationStatus.READ
        notif.read_at = now
        updated += 1
    await db.commit()
    return {"marked_read": updated}


@router.get("/{notification_id}", response_model=NotificationResponse)
async def get_my_notification(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Notification).filter(Notification.id == notification_id))
    notif = res.scalars().first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this notification")
    return notif


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Notification).filter(Notification.id == notification_id))
    notif = res.scalars().first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this notification")

    notif.status = NotificationStatus.READ
    notif.read_at = datetime.utcnow()
    await db.commit()
    await db.refresh(notif)
    return notif


@router.websocket("/ws")
async def notifications_websocket(
    websocket: WebSocket,
    token: str = Query(...),
):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            await websocket.close(code=4001)
            return
    except JWTError:
        await websocket.close(code=4001)
        return

    await connection_manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        connection_manager.disconnect(user_id, websocket)
