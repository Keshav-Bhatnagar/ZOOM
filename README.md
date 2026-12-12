# Zoom Web App Clone

A fullstack Zoom-style video meeting web application built with **Next.js (App Router)**, **FastAPI**, and **SQLite (SQLAlchemy 2.0)**.

---

## 1. Product Overview

### Features & How to Use Them
- **Dashboard (`/`)**:
  - **New Meeting (Instant)**: Starts a live meeting immediately with a unique 10-digit Meeting ID and redirects you into the room.
  - **Schedule (`/schedule`)**: Create a future meeting with a topic, optional description, date/time, and duration.
  - **Join a Meeting**: Enter any 10-digit Meeting ID (with or without dashes) and your display name to join an active or scheduled meeting.
  - **Upcoming & Recent Tabs**: View upcoming scheduled meetings (sorted by start time) and past ended meetings (newest first) with participant counts.
- **Meeting Room (`/meeting/[code]`)**:
  - **Pre-Join & Waiting Room**: Direct invite visitors enter their display name; non-host guests wait in the Waiting Room until admitted by the host in real time.
  - **Media & Controls**: Camera (`getUserMedia`) + Mic with Web Audio API speaking-detection ring, `"Your mic is muted."` / `"You are host now."` status banners, and **Share Screen** (`getDisplayMedia`).
  - **Record + Upload**: Records camera/screen + mic via `MediaRecorder` and uploads `.webm` to FastAPI (`/recordings`).
  - **Collaboration**: Real-time **In-Meeting Chat** (WebSockets), **Whiteboards** (HTML5 `<canvas>`), **My Notes** (auto-saved to `localStorage` + `.txt` export), **Live Captions** (Web Speech API), **React** emoji reactions, and **View** switcher.
  - **Host Tools**: `Waiting room`, `Lock meeting`, `Chat` toggle, `Mute all`, **Admit**, and **Remove** participant controls.

> *Tip: Add screenshots of the Dashboard, Schedule form, and Meeting Room in `docs/screenshots/` and link them here.*

### Quick Start

**1. Backend (`http://localhost:8000`)**
```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
- Interactive API docs: `http://localhost:8000/docs`
- On first startup, the database (`zoom_clone.db`) is automatically created and seeded with default user **Alex Johnson** and 10 sample meetings.

**2. Frontend (`http://localhost:3000`)**
```powershell
cd frontend
npm run dev
```

---

## 2. Engineering Architecture

### High-Level Design (HLD)

```mermaid
flowchart LR
    UI["Next.js Frontend (localhost:3000)"] -->|"HTTP/JSON (fetch)"| API["FastAPI Router (/api/meetings)"]
    UI <-->|"WebSocket (ws://)"| WS["FastAPI WS (/ws/meetings/{code})"]
    API -->|"Pydantic Validation"| CRUD["crud.py (Business Logic)"]
    CRUD -->|"SQLAlchemy 2.0 ORM"| DB[("SQLite: zoom_clone.db")]
```

### Request & Data Pipeline
1. **Frontend (`frontend/src/lib/api.ts`)**: Sends typed `fetch()` requests to `http://localhost:8000/api/meetings/*`.
2. **FastAPI App (`backend/app/main.py`)**:
   - Enables CORS for `http://localhost:3000`.
   - Runs `lifespan` on startup: creates tables (`Base.metadata.create_all`) and seeds sample data (`seed.py`) if empty.
3. **Router (`backend/app/routers/meetings.py`)**: Validates request bodies with Pydantic (`schemas.py`), injects a DB session via `Depends(get_db)` (`database.py`), and delegates to `crud.py`.
4. **CRUD (`backend/app/crud.py`)**: Executes queries, generates unique 10-digit codes, manages meeting state transitions (`scheduled` → `live` → `ended`), and commits to SQLite.

### Low-Level Design (LLD)

#### Database Schema (`backend/app/models.py`)
- **`users`**: Stores the default user (`Alex Johnson`). Avoids auth complexity while keeping `host_id` foreign keys valid.
- **`meetings`**: Stores both `instant` and `scheduled` meetings.
  - `meeting_code` (`VARCHAR(11)`, unique, indexed): Stored as string to preserve exact 10-digit formatting.
  - `status` (`scheduled` | `live` | `ended`, indexed) & `scheduled_at` (UTC `DATETIME`, indexed): Enables fast dashboard tab queries.
- **`participants`**: Tracks who joined each meeting (`meeting_id` with `ON DELETE CASCADE`, nullable `user_id` for ad-hoc guests, `display_name`, `role`, `joined_at`, `left_at`).

#### API Endpoints (`backend/app/routers/meetings.py`)
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/meetings/instant` | Create instant `live` meeting + return `meeting_code` & `invite_link` |
| `POST` | `/api/meetings/schedule` | Schedule a future meeting |
| `GET` | `/api/meetings/upcoming` | List future `scheduled` meetings (sorted by `scheduled_at` asc) |
| `GET` | `/api/meetings/recent` | List `ended` meetings (newest first) |
| `GET` | `/api/meetings/{code}` | Validate & fetch meeting details (`404` if missing) |
| `POST` | `/api/meetings/{code}/join` | Add a participant row (`400` if ended) |
| `GET` | `/api/meetings/{code}/participants` | List participants for a meeting |
| `POST` | `/api/meetings/{code}/end` | End a meeting and close active participants |
| `PATCH` | `/api/meetings/{code}/mute-all` | Host control: mute all non-host participants |
| `PATCH` | `/api/meetings/{code}/participants/{id}/admit` | Host control: admit a waiting participant |
| `DELETE` | `/api/meetings/{code}/participants/{id}` | Host control: remove a participant |
| `POST` | `/api/meetings/{code}/recordings` | Upload a `.webm` meeting recording |
| `GET` | `/api/meetings/{code}/recordings` | List recordings for a meeting |
| `WS` | `/ws/meetings/{code}` | Real-time chat, waiting room admits & host events |

### Key Design Decisions (Why?)
- **SQLite + SQLAlchemy 2.0**: Zero-config local persistence with strict `PRAGMA foreign_keys=ON` and clean `Mapped` type annotations.
- **Modular `routers/` + `crud.py` + `schemas.py`**: Keeps HTTP routing, business logic, and validation separate and easy to test.
- **UTC Datetimes Everywhere**: Prevents timezone bugs between FastAPI (`timezone.utc`) and Next.js (`toLocaleString()`).
- **`/upcoming` & `/recent` Before `/{code}`**: Prevents FastAPI from matching `"upcoming"` or `"recent"` as a `{code}` path parameter.
