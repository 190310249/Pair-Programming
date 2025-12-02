from typing import Optional
from sqlmodel import SQLModel, Field
from uuid import uuid4

class Room(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    room_id: str = Field(default_factory=lambda: str(uuid4()), index=True)
    code: str = Field(default="")
