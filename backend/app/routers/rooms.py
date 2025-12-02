from fastapi import APIRouter, Depends
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select
from app.db import async_session
from app.models import Room

router=APIRouter()

async def get_session():
    async with async_session() as s:
        yield s

@router.post("/")
async def create_room(session: AsyncSession=Depends(get_session)):
    r=Room()
    session.add(r)
    await session.commit()
    await session.refresh(r)
    return {"roomId":r.room_id}

@router.get("/{room_id}")
async def get_room(room_id:str, session:AsyncSession=Depends(get_session)):
    q=await session.exec(select(Room).where(Room.room_id==room_id))
    r=q.first()
    if not r:
        r=Room(room_id=room_id, code="")
        session.add(r)
        await session.commit()
        await session.refresh(r)
    return {"roomId":r.room_id,"code":r.code}
