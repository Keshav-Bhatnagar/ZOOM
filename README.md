<keshavBhatnagar>

<div align="center">

<h1>🎥 Zoom Workplace — Real-Time Video Conferencing Platform</h1>

<p>
  <strong>Browser-native video meetings, real-time Waiting Room moderation, weekly scheduling, collaborative screen annotation, and server-persisted recordings — structured end-to-end from Product UX to Real-Time Systems Engineering.</strong>
</p>

<!-- Visual Tech Stack Badges -->
<p>
  <img src="https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16.5.1" />
  <img src="https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19.3.1" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3.3" />
  <img src="https://img.shields.io/badge/FastAPI-0.115.6-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI 0.115.6" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.0.36-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white" alt="SQLAlchemy 2.0.36" />
  <img src="https://img.shields.io/badge/WebRTC-Peer_Mesh-333333?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC Peer Mesh" />
  <img src="https://img.shields.io/badge/WebSockets-Room_Relay-0E71EB?style=for-the-badge&logo=socketdotio&logoColor=white" alt="WebSockets Room Relay" />
  <img src="https://img.shields.io/badge/SQLite-FK_Enforced-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Canvas-Live_Annotate-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5 Canvas Annotate" />
</p>

<!-- Feature & Domain Tag Pills -->
<p>
  <img src="https://img.shields.io/badge/Instant_10--Digit_Rooms-Live-FF742E?style=flat-square" alt="Instant Rooms" />
  <img src="https://img.shields.io/badge/Waiting_Room-Zero--Polling_Admit-0E71EB?style=flat-square" alt="Waiting Room" />
  <img src="https://img.shields.io/badge/Screen_Share-Viewer_%26_Annotate-10B981?style=flat-square" alt="Screen Share and Annotate" />
  <img src="https://img.shields.io/badge/Recording-WebM_Server_Archive-EF4444?style=flat-square" alt="Session Recording" />
  <img src="https://img.shields.io/badge/Calendar-Work_%26_Full_Week-6366F1?style=flat-square" alt="Calendar and Scheduler" />
  <img src="https://img.shields.io/badge/Author-keshavBhatnagar-111827?style=flat-square" alt="Author keshavBhatnagar" />
</p>

<!-- Quick Section Navigation -->
<p>
  <a href="#product-explanation">🎯 Product Explanation</a> ·
  <a href="#product-walkthrough">🖥️ Product Walkthrough</a> ·
  <a href="#technical-shift">🔀 The Technical Shift</a> ·
  <a href="#hld">🏗️ HLD &amp; Sequences</a> ·
  <a href="#lld">🔬 LLD &amp; Contracts</a> ·
  <a href="#trade-offs">⚖️ Trade-Offs</a> ·
  <a href="#quick-start">🚀 Quick Start</a>
</p>

</div>

<details open>
<summary><strong>📋 Evaluator Snapshot — Stack, Protocols &amp; Capabilities</strong></summary>

- **🏷️ Author Tag**: `<keshavBhatnagar>`
- **🎨 Frontend**: Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`
- **⚡ Backend**: FastAPI `0.115.6`, Uvicorn `0.32.1`, SQLAlchemy `2.0.36`, Pydantic `2.10.3`, SQLite (`PRAGMA foreign_keys=ON`)
- **📡 Real-Time Transport**: FastAPI WebSocket Room Fan-Out (`/ws/meetings/{code}`) + WebRTC Peer-to-Peer Mesh (`RTCPeerConnection`, STUN, in-place `replaceTrack`)
- **🎙️ Collaboration & Media APIs**: `getUserMedia`, `getDisplayMedia`, Web Audio `AudioContext` speaking detection, `MediaRecorder` (`.webm` upload), HTML5 `<canvas>` annotation & whiteboards, Web Speech API captions

</details>

---

<a id="product-explanation"></a>
## 🎯 1. Product Explanation — Vision, Problem & User Workflows

### 💡 What Problem This Solves
Browser-first remote collaboration frequently breaks down into two extremes: lightweight WebRTC demos with no persistence or host governance, or bloated native downloads before a user can even schedule or join a quick call.

This **Zoom Workplace** platform delivers the full operational lifecycle of a modern video conferencing workspace directly in the browser — from **calendar-driven scheduling** and **instant 10-digit meeting rooms** to **host-moderated Waiting Rooms**, **multi-party media calls**, **interactive screen annotation**, and **reproducible session recordings** — backed by a stateful REST + WebSocket backend.

### 👥 Core Personas & Product Value

| Persona | Primary Goals | Key Experience Delivered |
| :--- | :--- | :--- |
| 🧑‍💼 **Host / Team Lead** | Launch or schedule structured meetings and maintain complete room control | 1-click **New Meeting** (`10-digit` code or Personal Meeting ID `923 846 2779`), **Work week / Full week** calendar scheduling, real-time Waiting Room **Admit / Remove**, **Mute All**, **Host tools** security locks, and local/server `.webm` recording |
| 🙋 **Guest / Collaborator** | Join frictionlessly from a meeting ID or invite link without losing control of audio/video | Fast **Join Modal** parsing IDs or full URLs, pre-join mute/camera toggles, transparent **Waiting Room** lobby before hardware media turns on, live participant tiles with active-speaker rings, in-meeting chat, and emoji reactions |
| 🎨 **Presenter / Educator** | Present screens or ideas interactively with remote attendees | Browser/tab/window screen sharing (`getDisplayMedia`) with system audio, full-stage remote viewer focus mode (`"You are viewing <Name>'s screen"`), and synchronous **Annotate** controls (`Pen`, `Stamp`, `Spotlight`, `Eraser`, `Undo`/`Redo`, `.png` export) |

### 🧭 End-to-End User Journey

```mermaid
flowchart LR
    Start(["🏠 Workplace Home (/)"]) --> Action{"Choose Entry Flow"}
    Action -->|"Instant Launch"| NewMtg["🟠 New Meeting (10-digit ID / PMI)"]
    Action -->|"Scheduled Event"| CalSched["📅 Calendar / Schedule Two-Column Form"]
    Action -->|"Invite Link / Code"| JoinDlg["🔵 Join Modal (ID, URL, Audio/Video Prefs)"]

    NewMtg --> LiveRoom
    CalSched -->|"Start Now or Scheduled Time"| LiveRoom
    JoinDlg -->|"Host Identity"| LiveRoom
    JoinDlg -->|"Guest Identity"| WaitRoom["🛡️ Waiting Room Gate"]

    WaitRoom -->|"Host clicks Admit (Instant Push)"| LiveRoom["🎥 Live Meeting Stage (/meeting/[code])"]
    LiveRoom --> Collab["🤝 Audio/Video, Chat, Reactions & Host Tools"]
    LiveRoom --> Share["🖥️ Screen Share / Whiteboard + 🖍️ Canvas Annotate"]
    LiveRoom --> Rec["⏺️ Record Session (.webm) -> Server Archive"]
    LiveRoom --> EndCall(["🛑 End / Leave -> Meeting History (/)"])
```

### ✨ Product Capabilities Summary

| Icon | Capability | User-Facing Behavior | Built-In UX Safeguard |
| :---: | :--- | :--- | :--- |
| 🏠 | **Workplace Shell** | Persistent `64px` top bar (`Ctrl+K` quick meeting jump), `80px` left icon rail, pinned Settings dialog | Zero layout shift; responsive drawer collapse on narrower viewports |
| 📅 | **Smart Scheduling** | Quick popup expands cleanly to full two-column Zoom options (`Passcode`, `Waiting Room`, `Encryption`, `Repeat`, `Advanced`) | End time auto-tracks `+30 min` ahead; clicking calendar slots pre-fills exact date & hour |
| 🛡️ | **Waiting Room** | Guests wait safely outside the live call until explicitly admitted by the Host | Hardware camera/mic acquisition & WebRTC signaling stay disabled until admission |
| 🎙️ | **Speaking Detection** | Live emerald ring highlights active speakers; `Mute All` and per-device selectors work live | `5s` camera permission timeout prevents indefinite loading spinners on blocked hardware |
| 🖥️ | **Remote Share View** | Remote viewers automatically switch from gallery grid into a dedicated presentation stage | Height-locked flex layout (`min-h-0`) ensures bottom toolbar controls are never clipped |
| 🖍️ | **Live Canvas Annotate** | Freehand pen, checkmark stamps (`✓`), laser spotlight, eraser, 6 colors, `Undo`/`Redo`, and `.png` snapshot | Canvas stroke history survives toolbar collapse and window resizes via `ResizeObserver` |

---

<a id="product-walkthrough"></a>
## 🖥️ 2. Product Walkthrough (Verified Views)

### 2.1 🏠 Workplace Home Dashboard (`/`)

![Zoom Workplace Home Dashboard](docs/screenshots/home-dashboard.png)

The Home Hub (`frontend/src/app/page.tsx`) opens inside `DashboardShell` and serves as the mission control for every session:
- **🕒 Live Clock & Date Header (`ClockCard.tsx`)**: Client-hydrated local clock and calendar card aligned to today's schedule without SSR hydration mismatches.
- **⚡ Quick-Action Tiles (`MeetingActions.tsx`)**:
  - **New Meeting (`#ff742e`)**: Instantly launches a live session with an auto-generated 10-digit Meeting ID, or opens options to *Start with video*, *Start screen share*, or launch the seeded *Personal Meeting ID (`923 846 2779`)*.
  - **Join (`#0e71eb`)**: Opens the centered Join Meeting modal.
  - **Schedule (`#0e71eb`)**: Displays the live day-of-month badge and launches the Schedule dialog in place.
- **📌 Shortcuts & Live Agenda (`MeetingList.tsx`)**: Direct entry into **Personal Room**, **Calendar**, and **My Notes**, paired with live **Upcoming** and **Recent** meeting feeds synced immediately when meetings start, schedule, or end.

---

### 2.2 🔗 Join Meeting Dialog

![Zoom Join Meeting Modal](docs/screenshots/join-modal.png)

`JoinMeetingModal` provides one consistent path into any room:
- Accepts formatted/unformatted 10–11 digit Meeting IDs (`923 846 2779` or `9238462779`) or full invite URLs.
- Includes an integrated **recent & upcoming meetings selector (`⌄`)** right inside the Meeting ID field alongside the seeded Personal Meeting Room.
- Collapsible **Join options** let users edit their display name, connect with audio muted, or turn off video before entering.

---

### 2.3 🗓️ Weekly Calendar & Two-Column Scheduler (`/calendar`, `/schedule`)

| Compact Schedule Dialog Over Calendar | Complete Two-Column Options (`More Options`) |
| :---: | :---: |
| ![Compact Schedule Modal Over Calendar](docs/screenshots/schedule-compact.png) | ![Complete Two-Column Zoom Scheduler](docs/screenshots/schedule-advanced.png) |

- **Interactive Weekly Grid (`/calendar`)**: Left mini-month navigator, **Work week (5-day)** vs **Full week (7-day)** switcher, status filters (`All events`, `Upcoming`, `Past`), and clickable hourly cells that open the scheduler pre-filled to the exact clicked date and hour.
- **Progressive Disclosure Form (`ScheduleMeetingModal.tsx`)**:
  - **Quick Mode**: Date pickers, 15-minute time dropdowns, local timezone detection, `Repeat` cadence, and `Invitees`.
  - **Complete Two-Column Mode (`More Options` / `/schedule`)**: Expands into Zoom's full options grid — **Meeting ID** (`Generate Automatically` vs `PMI`), **Attachments**, **Meeting Security** (auto-generated 6-char Passcode & Waiting Room toggle), **Encryption** (`Enhanced` vs `End-to-end`), **Zoom AI**, **Workflows**, **My Notes**, **Meeting chat**, **Host/Participant Video toggles**, **Audio**, **Calendar**, and **Advanced** policy checkboxes — finishing with an invite confirmation card (**Copy Link** + **Start Now**).

---

### 2.4 🎙️ Live Multi-Participant Meeting Room & Host Controls (`/meeting/[code]`)

| Two-Participant Gallery & Docked Participants Panel | Participants `More` Controls & Zoom Chrome |
| :---: | :---: |
| ![Host Two-Participant Gallery View](docs/screenshots/meeting-host-gallery.png) | ![Participants More Menu & Stage](docs/screenshots/meeting-participants-menu.png) |

- **🚪 Pre-Join & Instant Waiting Room**: Non-host visitors enter `status="waiting"` while the host sees an immediate badge and one-click **Admit** / **Remove** controls inside the docked **Participants** panel — transitioning admitted guests onto the live stage without polling delays.
- **🧭 Top Bar & View Switcher**: Dark `#0c0d0f` bar displaying `(i)` Meeting Info card, live session timer, encryption shield, **My Notes** trigger, and **View** dropdown (**Speaker View**, **Gallery View**, **Hide Self View**, **Hide Non-video Participants**, **Fullscreen**).
- **🎛️ Docked Right Panels & Compact Bottom Toolbar**: Host moderation (**Admit**, **Remove**, **Mute All**, **Invite**, upward **More** menu, **Host tools** security locks), **Chat**, animated **Reactions** (with skin-tone & placement settings), **Record** (`.webm`), **More** (**Captions** via Web Speech API, **Whiteboards**, **Settings**), and stacked red **End / Leave** confirmation actions.

---

### 2.5 🖍️ Screen Sharing, Dedicated Remote Viewer Stage & Live Annotate

![In-Zoom Screen Share & Annotation Toolbar](docs/screenshots/meeting-screen-share-annotate.png)

- **📤 Dual Share Modes (`Share ^`)**: Launch either OS/window/tab **Screen Share** (`getDisplayMedia` with optional system audio) or an in-stage **Share Whiteboard** canvas directly inside the room.
- **👁️ Focused Remote Presentation View**: When any participant shares their screen, remote clients switch from an equal-split gallery into a full-width stage (`"You are viewing <Name>'s screen"`) with a compact corner PiP participant strip.
- **✏️ Live Canvas Annotator (`ScreenShareStage.tsx`)**: Interactive overlay with **Mouse Pointer**, **Draw Pen**, **Checkmark Stamp (`✓`)**, **Laser Spotlight**, **Eraser**, **6-Color Palette**, **Undo / Redo** (30-state stack), **Clear**, **Thin/Medium/Thick** stroke widths, **Save Screenshot (`.png`)** compositing stream + strokes, and clean **Stop Share** camera recovery.

---

### 2.6 💬 Team Chat Notes & Contacts (`/chat`, `/contacts`)

Persistent workspace views allow users to organize starred chat channels, browse workspace contacts, and escalate any thread or contact directly into a live backend meeting.

---

<a id="technical-shift"></a>
## 🔀 3. From Product to Engineering — The Technical Shift

Every user-facing promise above imposes concrete distributed systems, browser media, and database state guarantees. Rather than bolting features ad-hoc onto components, the architecture enforces strict boundaries between **declarative React UI**, **real-time WebRTC/Audio hooks**, **room-scoped WebSocket fan-out**, and **REST-backed SQLite persistence**.

### 🔗 Product Promise -> Engineering Mechanism Bridge

| Product Experience (Sections 1–2) | Technical Challenge | Engineering Mechanism Implemented |
| :--- | :--- | :--- |
| 🟠 **1-Click Instant Rooms** | Concurrent room creation must avoid ID collisions and load host state before WebSocket connect | `crud.create_instant_meeting()` retries 10-digit code generation up to `20` times inside SQLAlchemy transaction and seeds host `Participant` row upfront |
| 🛡️ **Zero-Polling Waiting Room** | Guests must enter live rooms the instant Host clicks **Admit** without leaking camera frames beforehand | Dual guard: DB initializes `status="waiting"` (`crud.py`); WS `RoomManager` pushes `participant-admitted` immediately; client gates `mediaReady = !isWaitingGuestValue` (`page.tsx`) |
| 🤝 **Glare-Free P2P Calls** | Simultaneous browser tab joins cause colliding SDP offers (`InvalidStateError`) | Deterministic UUID tie-breaker (`myId > remoteId`) in `useWebRTC.ts` guarantees strictly one offerer per peer pair |
| 🔄 **In-Call Camera <-> Screen Switch** | Swapping tracks mid-call triggers `InvalidAccessError: order of m-lines doesn't match` | Offerer pins fixed `(audio, video)` transceivers once; answerer runs `setRemoteDescription()` **before** `attachLocalTracksToTransceivers()`; screen swap uses in-place `sender.replaceTrack()` + `sharingScreen` broadcast |
| 🖍️ **Smooth Annotation Overlay** | React state re-renders drop fast mouse/pointer strokes on high-DPI displays | Synchronous ref-backed stroke state (`isDrawingRef`, `lastPointRef`) + `ResizeObserver` pixel buffer preservation (`willReadFrequently: true`) inside `ScreenShareStage.tsx` |
| ⏺️ **Durable Recordings** | Browser `MediaRecorder` blobs disappear on tab close | On recording stop, client posts `FormData` `.webm` to `/api/meetings/{code}/recordings`; FastAPI persists bytes to disk and mounts `/recordings/*` via `StaticFiles` |

### 🧱 Architectural Layer Breakdown

| Layer | Modules & Files | Core Responsibility |
| :--- | :--- | :--- |
| **Workplace Shell** | `frontend/src/components/DashboardShell.tsx` | Persistent sticky header with `Ctrl+K` meeting jump, `80px` left icon rail, pinned `Settings` dialog, responsive mobile navigation |
| **Scheduling & Calendar** | `ScheduleMeetingModal.tsx`, `/calendar`, `/schedule` | Quick popup expanding to full two-column Zoom options, 5/7-day calendar grid with hourly slot pre-fill, `zoom:meetings-updated` event bus |
| **Real-Time Media** | `useWebRTC.ts`, `useMeetingMedia.ts`, `useMeetingDevices.ts` | Glare-free `myId > remoteId` offer arbitration, m-line order lock, `5s` `getUserMedia` timeout guard, `AudioContext` speaking detection |
| **Screen Share & Edit** | `ScreenShareStage.tsx`, `WhiteboardModal.tsx` | Full-stage viewer layout, `getDisplayMedia` + system audio, synchronous pointer `<canvas>` annotator + `.png` frame compositor |
| **Signaling & Rooms** | `backend/app/routers/ws.py` (`RoomManager`) | Room-scoped WebSocket relay, 50-message chat history replay on connect, WebRTC SDP/ICE relay, disconnect cleanup for guest records |
| **REST & Persistence** | `backend/app/routers/meetings.py`, `crud.py`, `models.py` | Clean 3-layer Router -> CRUD -> ORM boundary, SQLite UTC datetime enforcement, cascading deletes, static `.webm` recording storage |

---

<a id="hld"></a>
## 🏗️ 4. Engineering Architecture — High-Level Design (HLD)

### 4.1 🌐 System Topology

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

### 4.2 🤝 End-to-End Guest Join, Waiting Room & WebRTC Handshake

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

### 4.3 📤 Screen Share State Sync & Stop-Share Recovery Flow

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

### 4.4 📂 Repository Structure

```text
ZOOM/
├── docs/
│   └── screenshots/                     # Verified screenshots embedded in README
├── docker-compose.yml                   # Local / VPS container stack with persistent volume
├── backend/
│   ├── app/
│   │   ├── config.py                    # Env-driven CORS, FRONTEND_URL, DATABASE_URL & RECORDINGS_DIR
│   │   ├── main.py                      # FastAPI app, CORS, StaticFiles(/recordings), lifespan seed
│   │   ├── database.py                  # SQLAlchemy engine (SQLite FK PRAGMA / Postgres-compatible)
│   │   ├── models.py                    # ORM models: User, Meeting, Participant, Recording
│   │   ├── schemas.py                   # Pydantic v2 validation + computed invite_link
│   │   ├── crud.py                      # Business logic, 10-digit code generator, host enforcement
│   │   ├── seed.py                      # Startup demo seeding (Alex Johnson + 10 sample rooms)
│   │   └── routers/
│   │       ├── meetings.py              # REST endpoints (/api/meetings/*)
│   │       └── ws.py                    # RoomManager WebSocket server (/ws/meetings/{code})
│   ├── recordings/                      # Saved .webm uploads served at /recordings/*
│   ├── .env.example                     # Backend environment template
│   ├── Dockerfile                       # Single-worker Uvicorn container ($PORT-aware)
│   └── requirements.txt
└── frontend/
    ├── .env.example                     # Frontend API & WebRTC TURN environment template
    ├── Dockerfile                       # Multi-stage Next.js standalone production image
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

<a id="lld"></a>
## 🔬 5. Engineering Architecture — Low-Level Design (LLD)

### 5.1 🗄️ Entity-Relationship & Database Schema (`backend/app/models.py`)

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

### 5.2 🔄 Meeting & Participant State Machines

```mermaid
stateDiagram-v2
    [*] --> scheduled : POST /api/meetings/schedule
    [*] --> live : POST /api/meetings/instant
    scheduled --> live : First participant joins (status transitions + sets started_at)
    live --> ended : Host calls POST /api/meetings/{code}/end (sets ended_at + closes left_at)
    ended --> [*]
```

- **🛡️ Participant Admission Guard**: Non-host joins in `crud.join_meeting()` default to `status="waiting"`, while matching the host identity (`display_name` case-insensitive match on seeded host `"Alex Johnson"`) yields `role="host", status="admitted"`.
- **📷 Media Acquisition Gating**: On the client (`frontend/src/app/meeting/[code]/page.tsx`), `mediaReady` stays `false` while `isWaitingGuestValue` is `true`, ensuring guests waiting in the lobby do not acquire hardware cameras/microphones or establish WebRTC peer connections until admitted.

### 5.3 🔌 REST & WebSocket Contract (`backend/app/routers/`)

#### 🌐 HTTP Endpoints

| Method | Path | Status | Behavior & Error Handling |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | `200` | Liveness check (`{"status": "ok"}`) |
| `POST` | `/api/meetings/instant` | `201` | Generates unique 10-digit code (20 collision retries), inserts host row, sets `status="live"` |
| `POST` | `/api/meetings/schedule` | `201` | Validates `MeetingSchedule` (`duration_minutes` `5..480`), inserts `status="scheduled"` |
| `GET` | `/api/meetings/upcoming` | `200` | Returns future `scheduled` meetings ordered by `scheduled_at ASC` with eager `host` & `participants` |
| `GET` | `/api/meetings/recent` | `200` | Returns `ended` meetings ordered by `ended_at DESC, created_at DESC` |
| `GET` | `/api/meetings/{code}` | `200`/`404` | Normalizes `-` and whitespace before lookup (`404` if unknown) |
| `POST` | `/api/meetings/{code}/join` | `201`/`400` | Rejects `ended` meetings (`400`), transitions `scheduled` -> `live`, creates `Participant` row |
| `GET` | `/api/meetings/{code}/participants` | `200` | Lists participants for the given meeting code |
| `PATCH` | `/api/meetings/{code}/mute-all` | `200` | Sets `is_muted=True` for all non-host participants |
| `PATCH` | `/api/meetings/{code}/participants/{participant_id}/admit` | `200` | Transitions `status="admitted"` for waiting participant (`404` if missing) |
| `DELETE` | `/api/meetings/{code}/participants/{participant_id}` | `204` | Deletes participant row (`404` if missing) |
| `POST` | `/api/meetings/{code}/end` | `200` | Sets meeting `status="ended"`, `ended_at`, and closes open `left_at` timestamps |
| `POST` | `/api/meetings/{code}/recordings` | `201` | Writes uploaded `.webm` blob to `backend/recordings/` and stores `Recording` metadata |
| `GET` | `/api/meetings/{code}/recordings` | `200` | Lists stored recordings newest-first (`file_url` served via `/recordings/*`) |

*(Static routes `/upcoming` and `/recent` are registered ahead of dynamic `/{code}` in `meetings.py` to prevent path-parameter shadowing.)*

#### ⚡ WebSocket Protocol (`WS /ws/meetings/{code}?participant_id=...`)

| Message `type` | Direction | Payload Highlights | Purpose |
| :--- | :---: | :--- | :--- |
| `register-participant` | C -> S | `participantId` | Binds socket to DB guest `id` for automatic cleanup on disconnect |
| `chat` | C -> S -> Room | `sender`, `text` | Recorded in `RoomManager.chat_history` (last 50 messages replayed on connect) & broadcast |
| `participant-joined` / `-admitted` / `-removed` | C -> S -> Room | `participantId` | Triggers instant client `getParticipants()` sync without waiting for 15s fallback poll |
| `mute-all` / `meeting-ended` | C -> S -> Room | — | Enforces room-wide mute refresh or kicks all clients cleanly back to `/` |
| `webrtc-hello` / `webrtc-hello-reply` | Peer <-> Room | `from`, `to?`, `name`, `videoOn`, `micOn`, `sharingScreen` | Peer discovery + initial media capabilities exchange |
| `webrtc-offer` / `webrtc-answer` | Peer -> Target | `from`, `to`, `sdp`, media flags | Target-filtered SDP negotiation via `RoomManager` |
| `webrtc-ice` | Peer -> Target | `from`, `to`, `candidate` | Trickle ICE candidate relay |
| `webrtc-media-state` | Peer -> Room | `from`, `name`, `videoOn`, `micOn`, `sharingScreen` | Instant UI sync for mute/video/screen-share layout switches |
| `webrtc-bye` | Peer -> Room | `from` | Triggers peer connection teardown on clean exit |

### 5.4 🛡️ Core WebRTC Signaling Invariants (`frontend/src/lib/useWebRTC.ts`)

1. **Deterministic Glare Avoidance (`myId > msg.from`)**: Both sides exchange `webrtc-hello` / `webrtc-hello-reply` with UUID `peerId`s, and strictly only the lexicographically greater peer creates the SDP offer — preventing dual-offer glare and `"Failed to set local answer sdp: Called in wrong state: stable"`.
2. **Transceiver & M-Line Order Stability**: The offerer always initializes fixed `(audio, video)` `sendrecv` transceivers once. The answerer applies `setRemoteDescription(offer)` **before** calling `attachLocalTracksToTransceivers()` (`replaceTrack()`), eliminating `InvalidAccessError: order of m-lines in subsequent offer doesn't match`.
3. **ICE Candidate Buffering**: Early `webrtc-ice` candidates arriving before `remoteDescription` is applied are buffered in `pendingIceRef` (bounded at 64 per peer) and drained immediately inside `applyRemoteDescription()`.
4. **Zero-Renegotiation Screen Switching**: Swapping `localVideoStream` between `camera.stream` and `screenStream` updates transceivers in-place via `sender.replaceTrack()` and broadcasts `sharingScreen` over `webrtc-media-state`.

---

<a id="trade-offs"></a>
## ⚖️ 6. Architectural Trade-Offs & Production Scaling Roadmap

| Component | Current Choice (Local & Single-Node) | Known Limitation | Production Migration Path |
| :--- | :--- | :--- | :--- |
| **📡 Media Topology** | Client-side WebRTC Peer-to-Peer Mesh (`useWebRTC.ts`) | Upstream bandwidth scales `O(N-1)` per peer (~2–6 users optimal) | Swap P2P `RTCPeerConnection` transport for a Selective Forwarding Unit (e.g., **LiveKit** or **mediasoup**) and mint room tokens in FastAPI |
| **🔌 WebSocket Fan-Out** | In-memory `RoomManager` (`dict[str, set[WebSocket]]`) | Bound to single Uvicorn worker memory | Replace in-memory `rooms`/`chat_history` with **Redis Pub/Sub** across horizontally scaled ASGI pods |
| **🗄️ Database & Migrations** | SQLite + `Base.metadata.create_all` + `PRAGMA foreign_keys=ON` | Single-writer file lock under heavy concurrent writes | Switch SQLAlchemy URL to **PostgreSQL** (`asyncpg`/`psycopg`) with versioned **Alembic** migrations |
| **⏺️ Recording Pipeline** | Browser `MediaRecorder` -> `POST .../recordings` -> local `recordings/` dir | Depends on host browser tab uptime; local disk isn't stateless | Upload chunks to **S3 / GCS** pre-signed URLs or run server-side headless **SFU Egress** workers |
| **🔐 Identity & Auth** | Seeded default host `"Alex Johnson"` + name-based host check | Evaluable out of the box, not suitable for untrusted multi-tenant auth | Enforce **OAuth2 / JWT** authentication, HTTP-only session cookies, and server-verified host ownership checks on moderation routes |

### 📌 Scope Notes
- `MeetingOut.invite_link` in `backend/app/schemas.py` reads `FRONTEND_URL` from `backend/app/config.py` (defaulting to `http://localhost:3000`; `window.location.origin` is used when copying invite links on the frontend).
- Interactive OS screen picking (`navigator.mediaDevices.getDisplayMedia`) and Web Speech API captions depend on desktop Chromium browser permissions and capabilities.
- `/chat` and `/contacts` pages persist demo collections in browser `localStorage` via `useLocalCollection` while escalating directly into live backend meetings.

---

<a id="quick-start"></a>
## 🚀 7. Quick Start & Local Verification

Open the profile menu and choose **Sign in or create an account** to try optional accounts. **Continue as demo user** opens the seeded workspace. Guests can join with a meeting ID or invite and a display name. Signed-in users own the meetings they create and have their own reusable Personal Room.

The backend creates the account tables in SQLite at startup. Passwords use salted scrypt hashes. Sign-in sessions expire after 12 hours, stay in the current browser tab, and can be revoked by signing out.

### 📦 Prerequisites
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
.\.venv\Scripts\python -m py_compile app\config.py app\main.py app\models.py app\schemas.py app\crud.py app\routers\meetings.py app\routers\ws.py
```

### 4. Deploy to Production (`Vercel + Railway/Render` or `Docker Compose`)

- **Option A — Vercel (Frontend) + Railway / Render (Backend)**:
  1. Deploy `backend/Dockerfile` as an always-on single-worker Web Service (`--workers 1` keeps in-memory WebSocket rooms consistent), mount a persistent volume at `/data`, and configure `backend/.env.example` vars:
     - `FRONTEND_URL=https://your-app.vercel.app`
     - `ALLOWED_ORIGINS=https://your-app.vercel.app`
     - `DATABASE_URL=sqlite:////data/zoom_clone.db`
     - `RECORDINGS_DIR=/data/recordings`
  2. Deploy `frontend/` to Vercel and set `frontend/.env.example` vars:
     - `NEXT_PUBLIC_API_URL=https://your-backend-service.example` (`https://` automatically upgrades signaling WebSockets to `wss://`)
     - `NEXT_PUBLIC_TURN_URL`, `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL` (recommended for internet calls across strict NAT/firewalls)
- **Option B — Docker Compose (Single VPS + Caddy/Nginx HTTPS)**:
  ```powershell
  docker compose up --build -d
  ```
  Both SQLite (`zoom_clone.db`) and `.webm` recordings persist cleanly inside the `zoom_data` volume at `/data`.

</keshavBhatnagar>
