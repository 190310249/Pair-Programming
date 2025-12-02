from fastapi import APIRouter
from pydantic import BaseModel

router=APIRouter()

class Req(BaseModel):
    code:str
    cursorPosition:int
    language:str

class Resp(BaseModel):
    suggestion:str

@router.post("/")
async def autocomplete(req:Req)->Resp:
    text=req.code
    pos=req.cursorPosition
    if pos>0 and pos<=len(text) and text[max(0,pos-6):pos].strip().endswith("def"):
        return Resp(suggestion=" function_name():\n    pass")
    return Resp(suggestion="# suggestion: try completing the expression")
