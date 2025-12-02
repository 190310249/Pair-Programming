# 🚀 PairProg — Fullstack Cloud IDE Mode (Option C)

**Features**
- FastAPI backend (WebSocket + REST)
- Monaco Editor UI (@monaco-editor/react)
- Multi-user cursors (basic, via WebSocket decorations)
- Docker Compose — Postgres, Backend, Frontend (nginx)
- DB wait script and netcat installed in backend image

---

## 📁 Project layout
```
/backend       # FastAPI app + Dockerfile + wait-for-db.sh + .env
/frontend      # Vite + React + Monaco + Dockerfile + nginx.conf
/docker-compose.yml
/.env          # optional root env (not required)
```

---

## 🧭 Quick Start (Docker Compose)
1. Build & start:
```bash
docker compose up --build
```
2. Open browser: http://localhost

> If you use `docker-compose` (legacy), it works too: `docker-compose up --build`

---

## 🔧 How it works
- Frontend (nginx) serves the built static site and proxies `/api/` and `/ws/` to backend.
- Backend waits for DB to be reachable (wait-for-db.sh) before starting uvicorn.
- WebSocket messages synchronize the editor content across connected clients in a room.

---

## 🧩 Monaco Editor & Multi-user cursors
- Monaco is integrated in `frontend/src/Editor.tsx` via `@monaco-editor/react`.
- Cursor/decorations support can be implemented by sending ranges via WebSocket and applying `editor.deltaDecorations`.
- This repo includes a basic editor and live sync of document text. To highlight remote cursors you'll need to send cursor ranges and apply decorations per-user.

---

## ✅ How to check the project is working
- Frontend: `http://localhost` (should load the app)
- Backend API: `curl http://localhost/api/rooms/` (POST to create a room)
- WebSocket: in browser DevTools -> Network -> WS, see messages on `/ws/{roomId}`

---

## 🪪 Notes & Troubleshooting
- If Docker build fails due to npm lockfile problems, frontend Dockerfile uses `npm install --legacy-peer-deps` to avoid strict `npm ci` lock checks.
- If backend fails to connect to DB, ensure Postgres container is healthy. Backend includes a wait script to avoid racing.

---

## 📦 Production ideas
- Build frontend assets in CI and serve through a CDN/nginx (cache headers).
- Enable HTTPS (nginx + certbot) and set proper envs for DB and secrets.
- Add authentication & per-user cursors persistence.

---

## 📄 License
MIT


## ✅ Multi-user cursor demo
- Each client generates a short userId and picks a color.
- Cursors are sent as `type: 'cursor'` WebSocket messages and broadcast to other clients.
- Cursor state is kept in-memory per-room on the server and sent to newly joined clients via the `init` message.


NOTE: Added monaco-editor dependency and vite.config.ts optimizeDeps to allow building Monaco inside Docker.
