from fastapi import FastAPI
from app.db import init_db
from app.routers.rooms import router as rooms_router
from app.routers.autocomplete import router as ac_router
from app.routers.ws import router as ws_router

app = FastAPI()
app.include_router(rooms_router, prefix="/api/rooms")
app.include_router(ac_router, prefix="/api/autocomplete")
app.include_router(ws_router, prefix="/ws")

@app.on_event("startup")
async def startup():
    await init_db()
