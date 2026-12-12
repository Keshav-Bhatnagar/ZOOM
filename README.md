<keshavBhatnagar><keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>
<keshavBhatnagar>


# Zoom Workplace — Real-Time Video Conferencing Platform

<details open>
<summary><strong>Project Metadata & Evaluation Snapshot</strong></summary>

- **Author Tag**: `<keshavBhatnagar>`
- **Frontend Stack**: Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`
- **Backend Stack**: FastAPI `0.115.6`, Uvicorn `0.32.1`, SQLAlchemy `2.0.36`, Pydantic `2.10.3`, SQLite (`PRAGMA foreign_keys=ON`)
- **Real-Time Transport**: FastAPI WebSocket Room Fan-Out (`/ws/meetings/{code}`) + WebRTC Peer-to-Peer Mesh (`RTCPeerConnection`, STUN, dynamic `replaceTrack`)
- **Media & Collaboration APIs**: `getUserMedia`, `getDisplayMedia`, Web Audio `AudioContext` speaking detection, `MediaRecorder` (`.webm` upload), HTML5 `<canvas>` annotation & whiteboards, Web Speech API captions

</details>

A full-stack, production-structured **Zoom Workplace** web application engineered with **Next.js (App Router)**, **FastAPI**, **SQLAlchemy 2.0**, **WebSockets**, and **WebRTC**. It delivers Zoom's exact workplace layout across scheduling, calendar management, instant meetings, Waiting Room host moderation, real-time multi-party audio/video/screen sharing, interactive screen annotation, and server-persisted session recordings.

---

## Architecture & Feature Highlights at a Glance

| Layer | Technology & Implementation | Key Engineering Highlights |
| :--- | :--- | :--- |
| **Workplace Shell** | Next.js App Router (`frontend/src/components/DashboardShell.tsx`) | Persistent sticky header with `Ctrl+K` meeting jump, `80px` left icon rail, pinned `Settings` dialog, responsive mobile navigation |
| **Scheduling & Calendar** | `ScheduleMeetingForm`, `/calendar`, `/schedule` | Quick popup expanding to full two-column Zoom options (`Meeting ID`, `Passcode`, `Waiting Room`, `Encryption`, `Advanced`), 5/7-day grid with slot pre-fill |
| **Real-Time Media** | `useWebRTC.ts`, `useMeetingMedia.ts`, `useMeetingDevices.ts` | Glare-free `myId > remoteId` offer arbitration, m-line order lock (`setRemoteDescription` before `replaceTrack`), 5s `getUserMedia` timeout guard, `AudioContext` speaking detection |
| **Screen Share & Edit** | `ScreenShareStage.tsx`, `WhiteboardModal.tsx` | Full-stage viewer layout (`"You are viewing <Name>'s screen"`), `getDisplayMedia` + system audio, synchronous pointer `<canvas>` annotator (`Pen`, `Stamp`, `Spotlight`, `Eraser`, `Undo`/`Redo`, `.png` export) |
| **Signaling & Rooms** | `backend/app/routers/ws.py` (`RoomManager`) | Room-scoped WebSocket relay, 50-message chat history replay on connect, WebRTC SDP/ICE relay, disconnect cleanup for guest records |
| **REST & Persistence** | `backend/app/routers/meetings.py`, `crud.py`, `models.py` | Clean 3-layer Router → CRUD → ORM boundary, SQLite UTC datetime enforcement, cascading deletes, static `.webm` recording storage (`/recordings`) |

---

## 1. Product Overview & Walkthrough

### 1.1 Workplace Home Dashboard (`/`)

![Zoom Workplace Home Dashboard](docs/screenshots/home-dashboard.png)

The Home Hub (`frontend/src/app/page.tsx`) anchors the workspace inside `DashboardShell`:
- **Live Time & Date (`ClockCard.tsx`)**: Client-hydrated local time and date display (`Today` schedule alignment without SSR hydration mismatches).
- **Quick-Action Squircles (`MeetingActions.tsx`)**:
  - **New Meeting (`#ff742e`)**: Instantly creates a `live` meeting via `POST /api/meetings/instant` (auto-generating a unique 10-digit Zoom-style Meeting ID) and routes directly into `/meeting/[code]`. Its dropdown menu offers *Start with video*, *Start screen share* (`?share=1`), *Use Personal Meeting ID* (`923 846 2779`), and 1-click PMI copy.
  - **Join (`#0e71eb`)**: Opens Zoom's centered Join Meeting modal.
  - **Schedule (`#0e71eb`)**: Displays live day-of-month badge and opens the quick Schedule Meeting dialog right in context.
- **Shortcut Cards & Agenda (`MeetingList.tsx`)**: Direct entry points for **Personal Room** (`9238462779`), **Calendar**, and **My Notes**, followed by a dismissible calendar connection banner and live **Upcoming** / **Recent** tabs synced via `zoom:meetings-updated` custom events.

---

### 1.2 Join Meeting Dialog

![Zoom Join Meeting Modal](docs/screenshots/join-modal.png)

`JoinMeetingModal` (`frontend/src/components/JoinMeetingModal.tsx`) streamlines entry into any active or scheduled room:
- Accepts either a formatted/unformatted 10–11 digit Meeting ID (`923 846 2779` or `9238462779`) or a full `/meeting/[code]` invite URL via `parseMeetingCode()`.
- Includes an integrated recent/upcoming meetings dropdown (`⌄`) alongside the seeded Personal Meeting Room.
- Collapsible **Join options** let guests customize their display name, join muted (`?mute=1`), or start with video off (`?videoOff=1`).

---

### 1.3 Weekly Calendar & Complete Two-Column Scheduler (`/calendar`, `/schedule`)

| Compact Schedule Dialog Over Calendar | Complete Two-Column Options (`More Options`) |
| :---: | :---: |
| ![Compact Schedule Modal Over Calendar](docs/screenshots/schedule-compact.png) | ![Complete Two-Column Zoom Scheduler](docs/screenshots/schedule-advanced.png) |

- **Interactive Calendar Grid (`frontend/src/app/calendar/page.tsx`)**: Features a left mini-month navigator, **Work week (5-day)** / **Full week (7-day)** switcher, status filter (`All events`, `Upcoming`, `Past`), and clickable hourly slots that open the scheduler pre-filled with the exact clicked date and hour.
- **Progressive Disclosure Scheduler (`ScheduleMeetingModal.tsx`)**:
  - **Quick Mode**: Single-row start/end date & 15-minute time pickers (auto-keeping end time +30 minutes ahead), local timezone detection, `Repeat` selector, and `Invitees` field.
  - **Complete Mode (`More Options` & `/schedule`)**: Expands cleanly to Zoom's two-column specification with **Meeting ID** (`Generate Automatically` vs `PMI 923 846 2779`), **Attachments** multi-file picker, **Meeting Security** (auto-generated 6-char Passcode & Waiting Room toggle), **Encryption** (`Enhanced` vs `End-to-end`), **Zoom AI**, **Workflows**, **My Notes**, **Meeting chat**, **Video** switches (`Host` / `Participant`), **Audio**, **Calendar**, and the collapsible **Advanced** policy group.
  - Submitting persists via `POST /api/meetings/schedule` and outputs a confirmation card with Meeting ID, Passcode, Invite Link (`Copy`), and **Start Now** button.

---

### 1.4 Live Multi-Participant Meeting Room & Host Controls (`/meeting/[code]`)

| Two-Participant Gallery & Docked Participants Panel | Participants `More` Controls & Zoom Chrome |
| :---: | :---: |
| ![Host Two-Participant Gallery View](docs/screenshots/meeting-host-gallery.png) | ![Participants More Menu & Stage](docs/screenshots/meeting-participants-menu.png) |

Built in `frontend/src/app/meeting/[code]/page.tsx`, the meeting room provides deterministic host/guest lifecycle management:
- **Pre-Join & Real-Time Waiting Room**: Direct invite visitors confirm their display name; non-host guests enter `status="waiting"` until the host clicks **Admit** (`PATCH /api/meetings/{code}/participants/{id}/admit`), triggering an immediate `participant-admitted` WebSocket wakeup without polling delay.
- **Top Bar & `View` Switcher**: Minimal `#0c0d0f` header displaying `(i)` Meeting Info popover, live `HH:MM` / `MM:SS` timer, encryption shield, **My Notes** drawer trigger, and **View** dropdown (**Speaker View**, **Gallery View**, **Hide Self View**, **Hide Non-video Participants**, **Fullscreen**).
- **Audio/Video Controls & Speaking Ring**: Camera (`getUserMedia`) with 5s permission timeout fallback (`useMeetingMedia.ts`), device switcher (`MeetingDeviceSelect.tsx`), `AudioContext` microphone energy analysis highlighting active speakers in emerald green, and Zoom's red-slash muted/off bottom icons.
- **Full-Height Docked Drawer (`Participants`, `Chat`, `Host tools`, `My Notes`)**:
  - **Host Moderation**: Waiting Room queue (`Admit` / `Remove`), per-guest `Remove` (`DELETE`), `Mute All` (`PATCH`), `Invite` clipboard copy, upward **More** menu (*Ask all to unmute*, *Mute all upon entry*, *Host tools*), and **Host tools** security toggles (`Waiting Room`, `Lock meeting`, `Unmute self`, `Start video`, `Chat`, `Rename self`).
  - **Bottom Toolbar**: Compact Zoom bar featuring `Audio`/`Unmute`, `Video`/`Stop Video`, `Participants` (with live count badge), `Chat`, `React` emoji animations (configurable skin tone & placement), `Share`, `Record` (`.webm` upload via `MediaRecorder`), `Host tools`, `More` (`Captions` via Web Speech API, `Whiteboards`, `Settings`), and stacked red octagon **End** / **Leave** menu (*End Meeting for All* vs *Leave Meeting*).

---

### 1.5 Screen Sharing, Dedicated Remote Viewer Stage & Live Annotate

![In-Zoom Screen Share & Annotation Toolbar](docs/screenshots/meeting-screen-share-annotate.png)

- **Dual Share Modes (`Share ^` Popover)**:
  - **Share Screen / Window / Tab**: Captures browser display/window/tab (`navigator.mediaDevices.getDisplayMedia`) with toggleable system audio, injects the screen track into active WebRTC peer connections, and broadcasts `sharingScreen: true`.
  - **Share Whiteboard (with Annotate)**: Opens an interactive dark canvas directly inside the meeting stage (`ScreenShareStage.tsx`) with pre-opened annotation controls.
- **Dedicated Remote Presentation View**: When a remote participant shares their screen (`activeRemoteShare`), all admitted viewers automatically transition from a 50/50 split into a full-stage viewer layout (`"You are viewing <Name>'s screen"`) with a compact bottom-right PiP participant strip and zero bottom-toolbar clipping (`min-h-0` height containment).
- **Interactive Annotator (`ScreenShareStage.tsx`)**:
  - Synchronous ref-backed `<canvas>` (`isDrawingRef`, `lastPointRef`, `ResizeObserver`, `willReadFrequently: true`) preserves strokes even when collapsing the toolbar.
  - Tools: **Mouse Pointer**, **Draw Pen**, **Checkmark Stamp (`✓`)**, **Laser Spotlight**, **Eraser**, **6-Color Swatch Palette**, **Undo / Redo** (30-state stack), **Trash Clear**, **More (`•••`)** (**Thin / Medium / Thick** stroke + **Save Screenshot (`.png`)** compositing video + strokes), and **Red `Stop Share`** recovery restoring camera tracks and focusing the meeting tab cleanly.

---

### 1.6 Team Chat Notes & Contacts (`/chat`, `/contacts`)

Supporting sidebar workspaces backed by `useLocalCollection.ts` (`localStorage` sync across channels & directory entries) allow users to organize starred meeting threads, manage contacts, and escalate any thread or contact directly into a live meeting.

---

## 2. Quick Start & Local Verification

### Prerequisites
- **Node.js 20+** and `npm`
- **Python 3.12+** (with virtual environment at `backend/.venv`)

### 1. Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

- On startup (`lifespan` in `backend/app/main.py`), SQLAlchemy creates `backend/zoom_clone.db` (`Base.metadata.create_all`) and runs `seed_database()` (`backend/app/seed.py`) if empty:
  - Default user: **Alex Johnson** (`alex.johnson@zoomclone.local`)
  - **4** upcoming scheduled meetings, **5** historical ended meetings with participant history, and **1** live Personal Meeting Room (`9238462779`).
- Interactive Swagger / OpenAPI docs: `http://localhost:8000/docs`
- Health endpoint: `GET http://localhost:8000/api/health`

### 2. Start the Next.js Frontend (`http://localhost:3000`)

```powershell
cd frontend
npm run dev
```

*(Optionally set `NEXT_PUBLIC_API_URL` if hosting the backend on another origin; defaults cleanly to `http://localhost:8000`.)*

### 3. Build, Lint & Syntax Verification

```powershell
# Frontend ESLint, TypeScript check & production Turbopack build
cd frontend
npm run lint
npx tsc --noEmit
npm run build

# Backend syntax verification
cd ..\backend
.\.venv\Scripts\python -m py_compile app\main.py app\models.py app\schemas.py app\crud.py app\routers\meetings.py app\routers\ws.py
```

---

## 3. Engineering Architecture — High-Level Design (HLD)

### 3.1 System Topology

```mermaid
flowchart TB
    subgraph Client["Next.js 16.5 Client (localhost:3000)"]
        UI["App Router Pages & UI Components"]
        Hooks["Media & State Hooks (useMeetingMedia, useWebRTC, useMeetingDevices)"]
        MediaAPIs["Browser Media APIs (getUserMedia, getDisplayMedia, MediaRecorder, Canvas, AudioContext)"]
        UI <--> Hooks
        Hooks <--> MediaAPIs
    end

    subgraph Peers["Remote Browser Clients"]
        PeerBrowser["Guest / Co-Participant WebRTC Peer"]
    end

    subgraph Server["FastAPI Backend (localhost:8000)"]
        REST["Meetings REST Router (/api/meetings/*)"]
        WS["RoomManager WebSocket Relay (/ws/meetings/{code})"]
        Static["StaticFiles Mount (/recordings)"]
        CRUD["Business Logic & Lifecycle Rules (crud.py)"]
        REST --> CRUD
    end

    subgraph Storage["Persistence Layer"]
        DB[("SQLite (zoom_clone.db) - PRAGMA foreign_keys=ON")]
        Disk[("Local Filesystem (backend/recordings/*.webm)")]
    end

    UI -->|"HTTP/JSON (fetch)"| REST
    UI <-->|"Signaling, Chat & Host Events (ws://)"| WS
    MediaAPIs -->|"POST FormData (.webm)"| REST
    UI -->|"Playback / Download"| Static
    CRUD -->|"SQLAlchemy 2.0 ORM"| DB
    REST -->|"Write Bytes"| Disk
    Static -->|"Read Bytes"| Disk
    MediaAPIs <-->|"RTP Audio, Video & Screen Tracks (STUN P2P)"| PeerBrowser
    WS -.->|"SDP Offers, Answers, ICE & Media State"| PeerBrowser
```

### 3.2 End-to-End Guest Join, Waiting Room & WebRTC Handshake

```mermaid
sequenceDiagram
    actor Host as Host (Alex Johnson)
    actor Guest as Guest (kb)
    participant API as FastAPI REST
    participant WS as RoomManager WebSocket
    participant RTC as WebRTC Peer Mesh

    Host->>API: POST /api/meetings/instant
    API-->>Host: 201 Created (meeting_code, status=live)
    Host->>WS: Connect /ws/meetings/{code}
    Guest->>API: POST /api/meetings/{code}/join (display_name="kb")
    API-->>Guest: 201 Created (role="guest", status="waiting")
    Guest->>WS: Connect /ws/meetings/{code} + send participant-joined
    WS-->>Host: Broadcast participant-joined
    Host->>API: GET /api/meetings/{code}/participants
    Host->>API: PATCH /api/meetings/{code}/participants/{id}/admit
    API-->>Host: 200 OK (status="admitted")
    Host->>WS: Send participant-admitted (participantId)
    WS-->>Guest: Broadcast participant-admitted
    Guest->>Guest: Transition from Waiting Room -> Meeting Stage + start Media
    Guest->>WS: Send webrtc-hello (from=peerId, videoOn, micOn, sharingScreen)
    WS-->>Host: Relay webrtc-hello
    Host->>WS: Send webrtc-hello-reply + SDP Offer (if hostId > guestId)
    WS-->>Guest: Relay webrtc-offer
    Guest->>RTC: setRemoteDescription(offer) -> replaceTrack() -> createAnswer()
    Guest->>WS: Send webrtc-answer + ICE Candidates
    WS-->>Host: Relay webrtc-answer + ICE Candidates
    Host->>RTC: Stream Host Audio & Video RTP
    Guest->>RTC: Stream Guest Audio & Video RTP
    RTC-->>Host: Deliver Remote Guest RTP Streams
    RTC-->>Guest: Deliver Remote Host RTP Streams
```

### 3.3 Screen Share State Sync & Stop-Share Recovery Flow

```mermaid
sequenceDiagram
    actor Sharer as Sharer (Host / Participant)
    actor Viewer as Remote Viewer
    participant UI as ScreenShareStage.tsx
    participant WebRTC as useWebRTC.ts
    participant WS as /ws/meetings/{code}

    Sharer->>UI: Click Share -> getDisplayMedia(video, audio)
    UI->>WebRTC: Pass screenStream + sharingScreen=true
    WebRTC->>WebRTC: sender.replaceTrack(screenVideoTrack)
    WebRTC->>WS: Send webrtc-media-state (sharingScreen=true)
    WS-->>Viewer: Update activeRemoteShare
    Viewer->>Viewer: Switch Gallery Grid -> Full-Stage Presentation View
    Sharer->>UI: Annotate on Canvas (Pen, Stamp, Color, Undo/Redo)
    Sharer->>UI: Click "Stop Share" (or Browser Track onended fires)
    UI->>UI: Stop tracks, clear stream, restore window.focus()
    WebRTC->>WebRTC: sender.replaceTrack(cameraVideoTrack)
    WebRTC->>WS: Send webrtc-media-state (sharingScreen=false)
    WS-->>Viewer: Revert Presentation View -> Gallery / Speaker Grid
```

### 3.4 Repository Structure

```text
ZOOM/
├── docs/
│   └── screenshots/                     # Verified screenshots embedded in README
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app, CORS, StaticFiles(/recordings), lifespan seed
│   │   ├── database.py                  # SQLAlchemy engine, PRAGMA foreign_keys=ON, get_db dependency
│   │   ├── models.py                    # ORM models: User, Meeting, Participant, Recording
│   │   ├── schemas.py                   # Pydantic v2 validation + computed invite_link
│   │   ├── crud.py                      # Business logic, 10-digit code generator, host enforcement
│   │   ├── seed.py                      # Startup demo seeding (Alex Johnson + 10 sample rooms)
│   │   └── routers/
│   │       ├── meetings.py              # REST endpoints (/api/meetings/*)
│   │       └── ws.py                    # RoomManager WebSocket server (/ws/meetings/{code})
│   ├── recordings/                      # Saved .webm uploads served at /recordings/*
│   └── requirements.txt
└── frontend/
    └── src/
        ├── app/
        │   ├── page.tsx                 # Workplace Home Hub
        │   ├── calendar/page.tsx        # 5/7-day Calendar grid + Schedule modal trigger
        │   ├── schedule/page.tsx        # Direct expanded two-column Scheduler route
        │   ├── chat/page.tsx            # LocalStorage chat channels
        │   ├── contacts/page.tsx        # LocalStorage directory + instant call
        │   └── meeting/[code]/page.tsx  # Full Zoom meeting room, Waiting Room & WebRTC orchestration
        ├── components/
        │   ├── DashboardShell.tsx       # 64px top header, Ctrl+K search, 80px sticky rail, Settings
        │   ├── ClockCard.tsx            # Hydration-safe live clock & date
        │   ├── MeetingActions.tsx       # Quick action tiles + shortcut cards
        │   ├── MeetingList.tsx          # Dismissible banner, toolbar & Upcoming/Recent feed
        │   ├── JoinMeetingModal.tsx     # Zoom-style Join modal + ID/link normalizer
        │   ├── ScheduleMeetingModal.tsx # Compact & Complete two-column Schedule form/modal
        │   ├── ScreenShareStage.tsx     # Shared stream stage + Canvas annotation engine
        │   ├── MeetingCameraPreview.tsx # Aspect-preserving self-view + PiP compact mode
        │   ├── MeetingMediaControl.tsx  # Audio/Video button + device chevron popover wrapper
        │   ├── MeetingDeviceSelect.tsx  # Hardware microphone/camera/speaker selector
        │   ├── MeetingSettings.tsx      # Multi-tab meeting preferences modal
        │   ├── HostToolsPanel.tsx       # Security toggles (Waiting Room, Lock, Chat, Rename)
        │   ├── WhiteboardModal.tsx      # Standalone modal whiteboard
        │   └── WorkspacePanel.tsx       # Shared 2-column layout primitives
        ├── lib/
        │   ├── api.ts                   # Typed fetch wrapper + endpoint client
        │   ├── useWebRTC.ts             # Peer mesh manager, glare tie-breaker & track replacement
        │   ├── useMeetingMedia.ts       # Camera/mic acquisition with 5s timeout & failure reasons
        │   ├── useMeetingDevices.ts     # Enumerate devices + live selection state
        │   ├── useMeetingPreferences.ts # Persisted meeting appearance/reaction settings
        │   └── useLocalCollection.ts    # ClientStorage state helper for /chat & /contacts
        └── types/meeting.ts             # Shared TypeScript interfaces
```

---

## 4. Engineering Architecture — Low-Level Design (LLD)

### 4.1 Entity-Relationship & Database Schema (`backend/app/models.py`)

```mermaid
erDiagram
    USERS ||--o{ MEETINGS : hosts
    USERS ||--o{ PARTICIPANTS : joins_as_known_user
    MEETINGS ||--o{ PARTICIPANTS : tracks
    MEETINGS ||--o{ RECORDINGS : stores

    USERS {
        int id PK
        string name "NOT NULL (max 100)"
        string email UK "UNIQUE NOT NULL (max 255)"
        string avatar_url "NULL"
        datetime created_at "UTC DateTime"
    }

    MEETINGS {
        int id PK
        string meeting_code UK "VARCHAR(11), UNIQUE, INDEXED"
        string title "NOT NULL (max 200)"
        text description "NULL (stores metadata tags)"
        string meeting_type "instant | scheduled"
        int host_id FK "-> users.id"
        datetime scheduled_at "UTC DateTime, INDEXED"
        int duration_minutes "DEFAULT 30 (5..480)"
        string status "scheduled | live | ended, INDEXED"
        datetime created_at "UTC DateTime"
        datetime started_at "NULL, UTC DateTime"
        datetime ended_at "NULL, UTC DateTime"
    }

    PARTICIPANTS {
        int id PK
        int meeting_id FK "-> meetings.id ON DELETE CASCADE"
        int user_id FK "NULL -> users.id"
        string display_name "NOT NULL (max 100)"
        string role "host | guest"
        string status "waiting | admitted"
        boolean is_muted "DEFAULT false"
        datetime joined_at "UTC DateTime"
        datetime left_at "NULL, UTC DateTime"
    }

    RECORDINGS {
        int id PK
        int meeting_id FK "-> meetings.id ON DELETE CASCADE"
        string filename "NOT NULL (max 255)"
        string file_url "NOT NULL (max 500)"
        int size_bytes "DEFAULT 0"
        datetime created_at "UTC DateTime"
    }
```

### 4.2 Meeting & Participant State Machines

```mermaid
stateDiagram-v2
    [*] --> scheduled : POST /api/meetings/schedule
    [*] --> live : POST /api/meetings/instant
    scheduled --> live : First participant joins (status transitions + sets started_at)
    live --> ended : Host calls POST /api/meetings/{code}/end (sets ended_at + closes left_at)
    ended --> [*]
```

- **Participant Admission Guard**: Non-host joins in `crud.join_meeting()` default to `status="waiting"`, while matching the host identity (`display_name` case-insensitive match on seeded host `"Alex Johnson"`) yields `role="host", status="admitted"`.
- **Media Acquisition Gating**: On the client (`frontend/src/app/meeting/[code]/page.tsx`), `mediaReady` stays `false` while `isWaitingGuestValue` is `true`, ensuring guests waiting in the lobby do not acquire hardware cameras/microphones or establish WebRTC peer connections until admitted.

### 4.3 REST & WebSocket Contract (`backend/app/routers/`)

#### HTTP Endpoints

| Method | Path | Status | Behavior & Error Handling |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | `200` | Liveness check (`{"status": "ok"}`) |
| `POST` | `/api/meetings/instant` | `201` | Generates unique 10-digit code (20 collision retries), inserts host row, sets `status="live"` |
| `POST` | `/api/meetings/schedule` | `201` | Validates `MeetingSchedule` (`duration_minutes` `5..480`), inserts `status="scheduled"` |
| `GET` | `/api/meetings/upcoming` | `200` | Returns future `scheduled` meetings ordered by `scheduled_at ASC` with eager `host` & `participants` |
| `GET` | `/api/meetings/recent` | `200` | Returns `ended` meetings ordered by `ended_at DESC, created_at DESC` |
| `GET` | `/api/meetings/{code}` | `200`/`404` | Normalizes `-` and whitespace before lookup (`404` if unknown) |
| `POST` | `/api/meetings/{code}/join` | `201`/`400` | Rejects `ended` meetings (`400`), transitions `scheduled` → `live`, creates `Participant` row |
| `GET` | `/api/meetings/{code}/participants` | `200` | Lists participants for the given meeting code |
| `PATCH` | `/api/meetings/{code}/mute-all` | `200` | Sets `is_muted=True` for all non-host participants |
| `PATCH` | `/api/meetings/{code}/participants/{participant_id}/admit` | `200` | Transitions `status="admitted"` for waiting participant (`404` if missing) |
| `DELETE` | `/api/meetings/{code}/participants/{participant_id}` | `204` | Deletes participant row (`404` if missing) |
| `POST` | `/api/meetings/{code}/end` | `200` | Sets meeting `status="ended"`, `ended_at`, and closes open `left_at` timestamps |
| `POST` | `/api/meetings/{code}/recordings` | `201` | Writes uploaded `.webm` blob to `backend/recordings/` and stores `Recording` metadata |
| `GET` | `/api/meetings/{code}/recordings` | `200` | Lists stored recordings newest-first (`file_url` served via `/recordings/*`) |

*(Note: Static routes `/upcoming` and `/recent` are registered ahead of dynamic `/{code}` in `meetings.py` to prevent path-parameter shadowing.)*

#### WebSocket Protocol (`WS /ws/meetings/{code}?participant_id=...`)

| Message `type` | Direction | Payload Highlights | Purpose |
| :--- | :---: | :--- | :--- |
| `register-participant` | C → S | `participantId` | Binds socket to DB guest `id` for automatic cleanup on disconnect |
| `chat` | C → S → Room | `sender`, `text` | Recorded in `RoomManager.chat_history` (last 50 messages replayed on connect) & broadcast |
| `participant-joined` / `-admitted` / `-removed` | C → S → Room | `participantId` | Triggers instant client `getParticipants()` sync without waiting for 15s fallback poll |
| `mute-all` / `meeting-ended` | C → S → Room | — | Enforces room-wide mute refresh or kicks all clients cleanly back to `/` |
| `webrtc-hello` / `webrtc-hello-reply` | Peer ↔ Room | `from`, `to?`, `name`, `videoOn`, `micOn`, `sharingScreen` | Peer discovery + initial media capabilities exchange |
| `webrtc-offer` / `webrtc-answer` | Peer → Target | `from`, `to`, `sdp`, media flags | Target-filtered SDP negotiation via `RoomManager` |
| `webrtc-ice` | Peer → Target | `from`, `to`, `candidate` | Trickle ICE candidate relay |
| `webrtc-media-state` | Peer → Room | `from`, `name`, `videoOn`, `micOn`, `sharingScreen` | Instant UI sync for mute/video/screen-share layout switches |
| `webrtc-bye` | Peer → Room | `from` | Triggers peer connection teardown on clean exit |

### 4.4 Core WebRTC Signaling Invariants (`frontend/src/lib/useWebRTC.ts`)

1. **Deterministic Glare Avoidance (`myId > msg.from`)**: Both sides exchange `webrtc-hello` / `webrtc-hello-reply` with UUID `peerId`s, and strictly only the lexicographically greater peer creates the SDP offer—preventing dual-offer glare and `"Failed to set local answer sdp: Called in wrong state: stable"`.
2. **Transceiver & M-Line Order Stability**: The offerer always initializes fixed `(audio, video)` `sendrecv` transceivers once. The answerer applies `setRemoteDescription(offer)` **before** calling `attachLocalTracksToTransceivers()` (`replaceTrack()`), eliminating `InvalidAccessError: order of m-lines in subsequent offer doesn't match`.
3. **ICE Candidate Buffering**: Early `webrtc-ice` candidates arriving before `remoteDescription` is applied are buffered in `pendingIceRef` (bounded at 64 per peer) and drained immediately inside `applyRemoteDescription()`.
4. **Zero-Renegotiation Screen Switching**: Swapping `localVideoStream` between `camera.stream` and `screenStream` updates transceivers in-place via `sender.replaceTrack()` and broadcasts `sharingScreen` over `webrtc-media-state`.

---

## 5. Key Engineering Trade-Offs & Production Scaling Roadmap

| Component | Current Choice (Local & Single-Node) | Known Limitation | Production Migration Path |
| :--- | :--- | :--- | :--- |
| **Media Topology** | Client-side WebRTC Peer-to-Peer Mesh (`useWebRTC.ts`) | Upstream bandwidth scales `O(N-1)` per peer (~2–6 users optimal) | Swap P2P `RTCPeerConnection` transport for a Selective Forwarding Unit (e.g., **LiveKit** or **mediasoup**) and mint room tokens in FastAPI |
| **WebSocket Fan-Out** | In-memory `RoomManager` (`dict[str, set[WebSocket]]`) | Bound to single Uvicorn worker memory | Replace in-memory `rooms`/`chat_history` with **Redis Pub/Sub** across horizontally scaled ASGI pods |
| **Database & Migrations** | SQLite + `Base.metadata.create_all` + `PRAGMA foreign_keys=ON` | Single-writer file lock under heavy concurrent writes | Switch SQLAlchemy URL to **PostgreSQL** (`asyncpg`/`psycopg`) with versioned **Alembic** migrations |
| **Recording Pipeline** | Browser `MediaRecorder` → `POST .../recordings` → local `recordings/` dir | Depends on host browser tab uptime; local disk isn't stateless | Upload chunks to **S3 / GCS** pre-signed URLs or run server-side headless **SFU Egress** workers |
| **Identity & Authorization** | Seeded default host `"Alex Johnson"` + name-based host check | Evaluable out of the box, not suitable for untrusted multi-tenant auth | Enforce **OAuth2 / JWT** authentication, HTTP-only session cookies, and server-verified host ownership checks on moderation routes |

### Scope Notes
- `MeetingOut.invite_link` in `backend/app/schemas.py` formats `http://localhost:3000/meeting/{meeting_code}` directly for local verification (`window.location.origin` is used when copying invite links on the frontend).
- Interactive OS screen picking (`navigator.mediaDevices.getDisplayMedia`) and Web Speech API captions depend on desktop Chromium browser permissions and capabilities.
- `/chat` and `/contacts` pages persist demo collections in browser `localStorage` via `useLocalCollection` while escalating directly into live backend meetings.

</keshavBhatnagar>
