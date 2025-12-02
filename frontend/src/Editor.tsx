import React, { useRef, useEffect, useState } from "react";
import Editor, { useMonaco } from "@monaco-editor/react";
import * as monaco from "monaco-editor";

type Range = { startLineNumber:number, startColumn:number, endLineNumber:number, endColumn:number };

export default function CodeEditor({ value, onChange, ws, userId, color }:
  { value:string, onChange:(v:string)=>void, ws: WebSocket | null, userId: string, color: string }) {

  const mon = useMonaco();
  const editorRef = useRef<any>(null);
  const remoteDecorations = useRef<Record<string,string>>({}); // userId -> decoration id

  useEffect(()=>{
    if(!mon) return;
    mon.editor.defineTheme('pairprog-theme', { base: 'vs', inherit: true, rules: [], colors: {} });
  },[mon]);

  useEffect(()=>{
    if(!ws || !userId) return;
    // send join with userId and color
    if(ws.readyState === 1){
      ws.send(JSON.stringify({ type: 'join', userId, color }));
    } else {
      const onopen = ()=> { ws.send(JSON.stringify({ type: 'join', userId, color })); ws.removeEventListener('open', onopen); }
      ws.addEventListener('open', onopen);
    }
    const onmsg = (ev:MessageEvent) => {
      try{
        const d = JSON.parse(ev.data);
        if(d.type === 'cursor' && d.userId && d.range){
          const rng:Range = d.range;
          if(!editorRef.current) return;
          const dec = {
            range: new monaco.Range(rng.startLineNumber, rng.startColumn, rng.endLineNumber, rng.endColumn),
            options: {
              className: 'remote-selection-' + (d.userId || 'u'),
              isWholeLine: false,
              hoverMessage: { value: '**Remote Cursor**' }
            }
          };
          const prev = remoteDecorations.current[d.userId];
          const ids = editorRef.current.deltaDecorations(prev ? [prev] : [], [dec]);
          remoteDecorations.current[d.userId] = ids[0];
          ensureStyleForUser(d.userId, d.color || '#ff00aa');
        } else if(d.type === 'init' && d.cursors){
          Object.keys(d.cursors).forEach(uid=>{
            const c = d.cursors[uid];
            if(c && c.range){
              const rng = c.range;
              const dec = {
                range: new monaco.Range(rng.startLineNumber, rng.startColumn, rng.endLineNumber, rng.endColumn),
                options: { className: 'remote-selection-' + uid, isWholeLine:false }
              };
              if(editorRef.current){
                const prev = remoteDecorations.current[uid];
                const ids = editorRef.current.deltaDecorations(prev ? [prev] : [], [dec]);
                remoteDecorations.current[uid] = ids[0];
                ensureStyleForUser(uid, c.color || '#ff00aa');
              }
            }
          });
        } else if(d.type === 'update'){
          // handled by parent App updating value prop
        }
      }catch(e){ console.warn(e) }
    };
    ws.addEventListener('message', onmsg);
    return ()=> ws.removeEventListener('message', onmsg);
  },[ws, userId, color, mon]);

  function ensureStyleForUser(userId:string, color:string){
    const className = 'remote-selection-' + userId;
    if(document.getElementById('style-'+className)) return;
    const style = document.createElement('style');
    style.id = 'style-'+className;
    style.innerHTML = `
      .monaco-editor .${className} { background: ${color}33; border-left: 2px solid ${color}; }
    `;
    document.head.appendChild(style);
  }

  function handleEditorMount(ed:any, monacoInstance:any){
    editorRef.current = ed;
    // expose globally so older code can access selection if needed
    (window as any).monacoEditorInstance = ed;
    // listen to selection change and send cursor updates
    ed.onDidChangeCursorSelection((e:any)=>{
      try{
        const sel = ed.getSelection();
        if(sel && ws && ws.readyState === 1 && userId){
          const rng = { startLineNumber: sel.startLineNumber, startColumn: sel.startColumn, endLineNumber: sel.endLineNumber, endColumn: sel.endColumn };
          ws.send(JSON.stringify({ type: 'cursor', userId, range: rng, color }));
        }
      }catch(err){ /* ignore */ }
    });
  }

  return <Editor
    height="80vh"
    defaultLanguage="javascript"
    value={value}
    onChange={(v)=>onChange(v || '')}
    onMount={handleEditorMount}
  />;
}
