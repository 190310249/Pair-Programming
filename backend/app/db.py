import os
from sqlmodel import SQLModel
from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlalchemy.orm import sessionmaker

DATABASE_URL=os.getenv("DATABASE_URL","sqlite+aiosqlite:///./dev.db")
engine=create_async_engine(DATABASE_URL, echo=False)
async_session=sessionmaker(engine,class_=AsyncSession,expire_on_commit=False)

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
