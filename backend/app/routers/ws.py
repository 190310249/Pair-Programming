from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, Any
from app.db import async_session
from sqlmodel import select
from app.models import Room
import time

router = APIRouter()

# rooms state: room_id -> { 'code': str, 'conns': set(WebSocket), 'cursors': {userId: {range,color,updated_at}} }
_rooms_state: Dict[str, Dict[str, Any]] = {}

async def get_room_obj(room_id: str):
    async with async_session() as s:
        q = await s.exec(select(Room).where(Room.room_id == room_id))
        r = q.first()
        return r

async def save_room_code(room_id: str, code: str):
    # persist to DB if room exists, else create
    async with async_session() as s:
        q = await s.exec(select(Room).where(Room.room_id == room_id))
        r = q.first()
        if not r:
            r = Room(room_id=room_id, code=code)
            s.add(r)
            await s.commit()
        else:
            r.code = code
            s.add(r)
            await s.commit()

@router.websocket("/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    await websocket.accept()
    state = _rooms_state.setdefault(room_id, {"code": "", "conns": set(), "cursors": {}})
    state["conns"].add(websocket)
    try:
        # send init: current code and existing cursors
        await websocket.send_json({"type": "init", "code": state["code"], "cursors": state["cursors"]})
        while True:
            data = await websocket.receive_json()
            t = data.get("type")
            if t == "join":
                # client announces userId and optional color; store color mapping if provided
                user = data.get("userId")
                color = data.get("color")
                if user and color:
                    curs = state["cursors"].get(user, {})
                    curs["color"] = color
                    curs.setdefault("range", None)
                    curs["updated_at"] = time.time()
                    state["cursors"][user] = curs
                    # broadcast join -> lets others show user presence
                    for conn in list(state["conns"]):
                        try:
                            if conn is not websocket: await conn.send_json({"type": "presence", "userId": user, "color": color})
                        except:
                            state["conns"].discard(conn)
            elif t == "update":
                code = data.get("code", "")
                state["code"] = code
                # persist asynchronously (don't await blocking callers) - but here we await save
                await save_room_code(room_id, code)
                # broadcast code update to others
                for conn in list(state["conns"]):
                    try:
                        if conn is not websocket:
                            await conn.send_json({"type": "update", "code": code})
                    except:
                        state["conns"].discard(conn)
            elif t == "cursor":
                # { type: "cursor", userId, range: {startLine, startCol, endLine, endCol}, color? }
                user = data.get("userId")
                rng = data.get("range")
                color = data.get("color")
                if not user: continue
                curs = state["cursors"].get(user, {})
                curs["range"] = rng
                if color:
                    curs["color"] = color
                curs["updated_at"] = time.time()
                state["cursors"][user] = curs
                # broadcast cursor to others
                for conn in list(state["conns"]):
                    try:
                        if conn is not websocket:
                            await conn.send_json({"type": "cursor", "userId": user, "range": rng, "color": curs.get("color")})
                    except:
                        state["conns"].discard(conn)
    except WebSocketDisconnect:
        state["conns"].discard(websocket)
    finally:
        state["conns"].discard(websocket)
