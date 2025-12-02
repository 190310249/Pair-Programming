import React, { useState, useRef, useEffect } from "react";
import CodeEditor from "./Editor";
import { nanoid } from "nanoid";

function randomColor() {
  const colors = ['#e11d48','#0ea5e9','#84cc16','#f97316','#8b5cf6','#06b6d4','#ef4444'];
  return colors[Math.floor(Math.random()*colors.length)];
}

export default function App(){
  const [roomId, setRoomId] = useState(""); 
  const [code, setCode] = useState(""); 
  const [ws, setWs] = useState<WebSocket|null>(null);
  const [userId] = useState(()=>nanoid(6));
  const [color] = useState(()=>randomColor());

  async function createRoom(){
    const r = await fetch('/api/rooms/', { method: 'POST' });
    const j = await r.json();
    setRoomId(j.roomId);
  }

  function joinRoom(){
    if(!roomId) return;
    const wsObj = new WebSocket(`${location.origin.replace(/^http/,'ws')}/ws/${roomId}`);
    wsObj.onmessage = (ev) => {
      const d = JSON.parse(ev.data);
      if(d.type === 'init') {
        setCode(d.code || '');
      }
      if(d.type === 'update') {
        setCode(d.code || '');
      }
    };
    wsObj.onopen = () => {
      wsObj.send(JSON.stringify({ type: 'join', userId, color }));
    };
    setWs(wsObj);
  }

  // send code changes to server
  function onChange(v: string){
    setCode(v);
    if(ws && ws.readyState === 1){
      ws.send(JSON.stringify({ type: 'update', code: v }));
    }
  }

  return <div style={{padding:20}}>
    <div style={{marginBottom:10}}>
      <button onClick={createRoom}>Create</button>
      <input placeholder="room id" value={roomId} onChange={e=>setRoomId(e.target.value)} />
      <button onClick={joinRoom}>Join</button>
      <span style={{marginLeft:10}}>Your id: {userId} <span style={{display:'inline-block',width:12,height:12,backgroundColor:color,marginLeft:6}}/></span>
    </div>
    <CodeEditor value={code} onChange={onChange} ws={ws} userId={userId} color={color} />
  </div>
}
