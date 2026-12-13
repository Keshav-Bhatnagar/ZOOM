<keshavBhatnagar>

<div align="center">

<h1>🎥 Zoom Workplace — Real-Time Video Conferencing Platform</h1>

<p>
  <strong>Browser-native video meetings, real-time Waiting Room moderation, weekly scheduling, collaborative screen annotation, zero-API-cost live subtitles &amp; AI summaries, and server-persisted recordings — structured end-to-end from Product UX to Real-Time Systems Engineering.</strong>
</p>

<!-- Visual Tech Stack Badges -->
<p>
  <img src="https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16.5.1" />
  <img src="https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19.3.1" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3.3" />
  <img src="https://img.shields.io/badge/FastAPI-0.115.6-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI 0.115.6" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.0.36-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white" alt="SQLAlchemy 2.0.36" />
  <img src="https://img.shields.io/badge/WebRTC-STUN_%2B_TURN-333333?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC STUN and TURN" />
  <img src="https://img.shields.io/badge/WebSockets-Room_Relay-0E71EB?style=for-the-badge&logo=socketdotio&logoColor=white" alt="WebSockets Room Relay" />
  <img src="https://img.shields.io/badge/SQLite-FK_Enforced-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Client_NLP-Zero--API_AI_Summary-7C3AED?style=for-the-badge" alt="Zero-API Client NLP AI Summary" />
</p>

<!-- Feature & Domain Tag Pills -->
<p>
  <img src="https://img.shields.io/badge/Instant_10--Digit_Rooms-Live-FF742E?style=flat-square" alt="Instant Rooms" />
  <img src="https://img.shields.io/badge/Waiting_Room-Zero--Polling_Admit-0E71EB?style=flat-square" alt="Waiting Room" />
  <img src="https://img.shields.io/badge/Screen_Share-Remote_Annotate_Sync-10B981?style=flat-square" alt="Remote Annotate Sync" />
  <img src="https://img.shields.io/badge/Live_Captions-EN_%7C_HI_%7C_Hinglish-8B5CF6?style=flat-square" alt="Multilingual Live Captions" />
  <img src="https://img.shields.io/badge/Recording-WebM_%2B_Room_Alert-EF4444?style=flat-square" alt="Session Recording" />
  <img src="https://img.shields.io/badge/Auth-Scrypt_%2B_Demo_Mode-059669?style=flat-square" alt="Scrypt Auth and Demo Mode" />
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
  <a href="#quick-start">🚀 Quick Start &amp; Deploy</a>
</p>

</div>

<details open>
<summary><strong>📋 Evaluator Snapshot — Stack, Protocols &amp; Capabilities</strong></summary>

- **🏷️ Author Tag**: `<keshavBhatnagar>`
- **🎨 Frontend**: Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`
- **⚡ Backend**: FastAPI `0.115.6`, Uvicorn `0.32.1`, SQLAlchemy `2.0.36`, Pydantic `2.10.3`, SQLite (`PRAGMA foreign_keys=ON` / PostgreSQL-ready URL config)
- **📡 Real-Time Transport**: FastAPI WebSocket Room Fan-Out (`/ws/meetings/{code}`) + WebRTC Peer-to-Peer Mesh (`RTCPeerConnection`, Google STUN + env-configured TURN, in-place `replaceTrack`)
- **🧠 Intelligence & Collaboration APIs**: Browser Web Speech API (`EN-US`, `HI/Hinglish`, `EN-IN`) + Client-Side NLP Extractive AI Summarizer (`meetingNlp.ts`), `getUserMedia`, `getDisplayMedia`, `AudioContext` speaking detection, `MediaRecorder` (`.webm` upload), HTML5 `<canvas>` multi-user annotation
- **🔐 Account & Room Governance**: Optional salted `scrypt` sign-up/sign-in (`/signin` + `/api/auth/*`) with 12-hour bearer sessions, seeded demo mode fallback (`Alex Johnson`), host ownership guards, and reusable Personal Meeting Rooms

</details>

---

<a id="product-explanation"></a>
## 🎯 1. Product Explanation — Vision, Problem & User Workflows

### 💡 What Problem This Solves
Browser-first remote collaboration frequently breaks down into two extremes: lightweight WebRTC demos with no persistence or host governance, or bloated native downloads before a user can even schedule or join a quick call.

This **Zoom Workplace** platform delivers the full operational lifecycle of a modern video conferencing workspace directly in the browser — from **optional workspace accounts**, **calendar-driven scheduling**, and **instant 10-digit meeting rooms** to **host-moderated Waiting Rooms**, **enforced participant controls**, **collaborative multi-user screen annotation**, **zero-API-cost live subtitles with AI takeaways**, and **server-persisted recordings** — backed by a stateful REST + WebSocket backend.

### 👥 Core Personas & Product Value

| Persona | Primary Goals | Key Experience Delivered |
| :--- | :--- | :--- |
| 🧑‍💼 **Host / Team Lead** | Launch or schedule structured meetings and maintain complete room control | 1-click **New Meeting** (`10-digit` code) or reusable **Personal Meeting Room** (`923 846 2779`), **Work week / Full week** calendar scheduling, Waiting Room **Admit / Remove**, enforced **Mute All**, **Ask All to Unmute**, **Host tools** participant locks (`Unmute self`, `Start video`, `Chat`, `Rename self`), and `.webm` recording with room-wide **`● REC`** alerts |
| 🙋 **Guest / Collaborator** | Join frictionlessly from a meeting ID or invite link without losing control of audio/video | Fast **Join Modal** parsing IDs or full URLs, pre-join mute/camera toggles, transparent **Waiting Room** lobby before hardware media turns on, live **Rename**, active-speaker rings, in-meeting chat, synced emoji **Reactions** with sender badges, and live subtitles |
| 🎨 **Presenter / Educator** | Present screens or whiteboards interactively with controlled audience collaboration | Browser/tab/window screen sharing (`getDisplayMedia`) with system audio, full-stage remote viewer presentation (`"You are viewing <Name>'s screen"` or `"whiteboard"`), sharer-controlled **Allow Annotate** access, and live **Takeaways & AI Summary** `.txt` export |

### 🧭 End-to-End User Journey

```mermaid
flowchart LR
    Start(["🏠 Workplace Home (/)"]) --> AuthOrDemo{"Account or Demo"}
    AuthOrDemo -->|"Optional Sign In / Sign Up"| SignIn["🔐 Account Workspace (/signin)"]
    AuthOrDemo -->|"Instant Demo User"| Action{"Choose Entry Flow"}
    SignIn --> Action

    Action -->|"Instant Launch / PMI"| NewMtg["🟠 New Meeting (10-digit ID / Reusable PMI)"]
    Action -->|"Scheduled Event"| CalSched["📅 Calendar / Schedule Two-Column Form"]
    Action -->|"Invite Link / Code"| JoinDlg["🔵 Join Modal (ID, URL, Audio/Video Prefs)"]

    NewMtg --> LiveRoom
    CalSched -->|"Start Now or Scheduled Time"| LiveRoom
    JoinDlg -->|"Host Identity"| LiveRoom
    JoinDlg -->|"Guest Identity"| WaitRoom["🛡️ Waiting Room Gate"]

    WaitRoom -->|"Host clicks Admit (Instant Push)"| LiveRoom["🎥 Live Meeting Stage (/meeting/[code])"]
    LiveRoom --> Collab["🤝 Enforced Host Controls, Rename, Chat & Synced Reactions"]
    LiveRoom --> Share["🖥️ Shared Screen / Whiteboard + 🖍️ Permission-Gated Canvas Annotate"]
    LiveRoom --> Captions["📝 Live Subtitles (EN/HI/Hinglish) -> 🧠 AI Summary Export"]
    LiveRoom --> Rec["⏺️ Record Session (.webm + Room REC Alert) -> Server Archive"]
    LiveRoom --> EndCall(["🛑 End / Leave -> Recent History (/)"])
```

### ✨ Product Capabilities Summary

| Icon | Capability | User-Facing Behavior | Built-In UX Safeguard |
| :---: | :--- | :--- | :--- |
| 🏠 | **Workplace Shell & Auth** | Persistent `64px` top bar (`Ctrl+K` quick jump), `80px` left rail, pinned Settings, optional `/signin` accounts | Continues seamlessly as seeded demo user (`Alex Johnson`) with zero setup required |
| 📅 | **Smart Scheduling** | Quick popup expands cleanly to full two-column Zoom options (`Passcode`, `Waiting Room`, `Encryption`, `Repeat`, `Advanced`) | End time auto-tracks `+30 min` ahead; clicking calendar slots pre-fills exact date & hour |
| 🛡️ | **Waiting Room & Host Tools** | Waiting lobby + live moderation (`Mute All`, `Ask All to Unmute`, `Remove`, `Rename self`, `Chat`, `Video`, `Unmute self`) | Media acquisition stays gated until admitted; disabled permissions immediately lock & disable guest tracks |
| 🖥️ | **Remote Share & Annotate** | Shared screens & whiteboards open focused viewer mode; sharers toggle **Allow Annotate** for remote collaborators | Normalized `[0..1]` canvas coords map strokes identically across desktop/mobile screen sizes |
| 🧠 | **Live Subtitles & AI Summary** | Live `EN-US` / `HI-Hinglish` / `EN-IN` speech captions + **Takeaways** panel (**Decisions**, **Actions**, **Questions**, **AI Summary**) | `$0` API cost client-side NLP filters noise, deduplicates speech, and exports crisp summaries |
| ⏺️ | **Recording & Alerts** | Uploads `.webm` recordings to server `/recordings/*` while alerting every participant with toast + **`● REC`** badge | Re-syncs active recording & whiteboard state automatically when late participants join |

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
- **📌 Shortcuts & Live Agenda (`MeetingList.tsx`)**: Direct entry into **Personal Room** (reusable by its host even after ending previous sessions), **Calendar**, **My Notes**, and profile menu access to optional `/signin` accounts, paired with live **Upcoming** and **Recent** meeting feeds.

---

### 2.2 🔗 Join Meeting Dialog

![Zoom Join Meeting Modal](docs/screenshots/join-modal.png)

`JoinMeetingModal` provides one consistent path into any room:
- Accepts formatted/unformatted 10–11 digit Meeting IDs (`923 846 2779` or `9238462779`) or full invite URLs.
- Includes an integrated **recent & upcoming meetings selector (`⌄`)** right inside the Meeting ID field alongside the Personal Meeting Room.
- Collapsible **Join options** let users edit their display name, connect with audio muted, or turn off video before entering.

---

### 2.3 🗓️ Weekly Calendar & Two-Column Scheduler (`/calendar`, `/schedule`)

| Compact Schedule Dialog Over Calendar | Complete Two-Column Options (`More Options`) |
| :---: | :---: |
| ![Compact Schedule Modal Over Calendar](docs/screenshots/schedule-compact.png) | ![Complete Two-Column Zoom Scheduler](docs/screenshots/schedule-advanced.png) |

- **Interactive Weekly Grid (`/calendar`)**: Left mini-month navigator, **Work week (5-day)** vs **Full week (7-day)** switcher, status filters (`All events`, `Upcoming`, `Past`), and clickable hourly cells that open the scheduler pre-filled to the exact clicked date and hour.
- **Progressive Disclosure Form (`ScheduleMeetingModal.tsx`)**:
  - **Quick Mode**: Date pickers, 15-minute time dropdowns, local timezone detection, `Repeat` cadence, and `Invitees`.
  - **Complete Two-Column Mode (`More Options` / `/schedule`)**: Expands into Zoom's full options grid — **Meeting ID**, **Attachments**, **Meeting Security**, **Encryption**, **Zoom AI**, **Workflows**, **My Notes**, **Meeting chat**, **Host/Participant Video toggles**, **Audio**, **Calendar**, and **Advanced** policy checkboxes — finishing with an invite confirmation card (**Copy Link** + **Start Now**).

---

### 2.4 🎙️ Live Multi-Participant Meeting Room & Host Controls (`/meeting/[code]`)

| Two-Participant Gallery & Docked Participants Panel | Participants `More` Controls & Zoom Chrome |
| :---: | :---: |
| ![Host Two-Participant Gallery View](docs/screenshots/meeting-host-gallery.png) | ![Participants More Menu & Stage](docs/screenshots/meeting-participants-menu.png) |

- **🚪 Pre-Join, Waiting Room & Self-Rename**: Non-host visitors enter `status="waiting"` while the host gets instant **Admit** / **Remove** controls. Admitted participants (and the host) can rename themselves inline in **Participants** (`Rename`) when `Rename self` is enabled.
- **🧭 Enforced Host Controls & View Bar**: Dark `#0c0d0f` header with `(i)` Meeting Info, live timer, **`● REC`** live indicator when anyone records, **My Notes / Takeaways** trigger, and **View** dropdown (**Speaker View**, **Gallery View**, **Hide Self View**, **Hide Non-video Participants**, **Fullscreen**). Host controls (**Mute All**, **Ask all to unmute**, **Remove**, and `Host tools` switches) enforce permissions directly on all connected clients.
- **📝 Live Captions & Zero-API AI Takeaways**: Turn on **Start Live Transcript** (`More → Show captions` or inside `My Notes → Takeaways`) to stream speaker-attributed subtitles (`EN-US` / `HI/Hinglish` / `EN-IN`), view live **Decisions**, **Action Items**, **Questions & Blockers**, and **Key Topics**, insert summaries into notes, or click **Export Summary** for a structured `meeting-<code>-ai-summary.txt` brief.

---

### 2.5 🖍️ Shared Screen / Whiteboard, Remote Viewer Mode & Live Annotate

![In-Zoom Screen Share & Annotation Toolbar](docs/screenshots/meeting-screen-share-annotate.png)

- **📤 Dual Share Modes (`Share ^` & `More → Whiteboards`)**: Launch OS/window/tab **Screen Share** (`getDisplayMedia`) or an interactive **Shared Whiteboard** stage visible to all participants.
- **👁️ Permission-Gated Remote Presentation**: Remote participants view `"You are viewing <Name>'s screen"` (or `"whiteboard"`) with live incoming strokes; when the sharer clicks **Allow Annotate**, viewers unlock the green Annotate pencil and draw back in real time.
- **✏️ Synchronous Canvas Annotator (`ScreenShareStage.tsx`)**: **Mouse Pointer**, **Draw Pen**, **Checkmark Stamp (`✓`)**, **Laser Spotlight**, **Eraser**, **6-Color Palette**, **Undo / Redo** (30-state stack), **Clear**, stroke widths, **Save Screenshot (`.png`)**, and clean **Stop Share** camera recovery.

---

### 2.6 💬 Team Chat Notes & Contacts (`/chat`, `/contacts`)

Persistent workspace views allow users to organize starred chat channels, browse workspace contacts, and escalate any thread or contact directly into a live backend meeting.

---

<a id="technical-shift"></a>
## 🔀 3. From Product to Engineering — The Technical Shift

Every user-facing promise above imposes concrete distributed systems, browser media, client-side NLP, and database state guarantees. Rather than bolting features ad-hoc onto components, the architecture enforces strict boundaries between **declarative React UI**, **real-time WebRTC/Audio/NLP hooks**, **room-scoped WebSocket fan-out**, and **REST-backed SQLAlchemy persistence**.

### 🔗 Product Promise -> Engineering Mechanism Bridge

| Product Experience (Sections 1–2) | Technical Challenge | Engineering Mechanism Implemented |
| :--- | :--- | :--- |
| 🟠 **Instant & Reusable PMI Rooms** | Concurrent code creation needs collision retries; ending a Personal Room shouldn't lock its host out later | `crud.create_instant_meeting()` retries 10-digit codes up to `20` times; `crud.join_meeting()` reopens ended `PERSONAL_MEETING_CODE` (`9238462779`) and clears stale guests when the host joins (`page.tsx` also calls `joinMeeting` on ended direct host URLs) |
| 🛡️ **Zero-Polling Waiting Room & Enforced Host Controls** | Guest cameras must stay off in lobby; host `Mute All` / `Unmute self` / `Start video` / `Chat` / `Rename self` toggles must affect remote clients immediately | DB enforces `status="waiting"` (`crud.py`); WS `RoomManager` pushes `participant-admitted`, `mute-all`, `ask-all-unmute`, `participant-removed`, and `host-settings`; `useMeetingMedia.forceDisable()` stops guest hardware tracks immediately |
| 🤝 **Glare-Free P2P Calls Across NATs** | Simultaneous joins cause SDP glare; strict internet Wi-Fi/4G networks fail STUN-only ICE | Deterministic UUID tie-breaker (`myId > remoteId`) + m-line lock in `useWebRTC.ts`; `buildIceServers()` layers `NEXT_PUBLIC_TURN_*` / `NEXT_PUBLIC_ICE_SERVERS` atop Google STUN |
| 🖍️ **Collaborative Multi-User Screen & Whiteboard Annotation** | Video-composited `captureStream` blocks remote participants from drawing back and blurs thin strokes | Normalized `[0..1]` `AnnotationOp` segments/stamps/clears sync over WebSocket (`annotate-op` + `annotate-permission`) at 60fps across different screen sizes while `sender.replaceTrack()` swaps camera <-> screen cleanly |
| 🧠 **Zero-Cost Subtitles & AI Summary Export** | Cloud STT/LLM APIs add latency, billing, and key-exposure risks | `useMeetingCaptions.ts` streams continuous browser Web Speech API results (coalesced interim frames + `EN-US`/`HI-Hinglish`/`EN-IN`); `meetingNlp.ts` runs multilingual normalization, Levenshtein intent matching, TF topic ranking, and fuzzy dedupe (`>= 0.78`) in `<1ms` |
| 🔐 **Optional Account Security + Demo Parity** | Evaluators need zero-login testing while signed-in users expect real credentials & ownership checks | `auth.py` implements salted `scrypt` hashes, timing-safe `hmac.compare_digest`, 12h bearer `AccountSession` tokens, and optional `optional_account` ownership enforcement on moderation routes |

### 🧱 Architectural Layer Breakdown

| Layer | Modules & Files | Core Responsibility |
| :--- | :--- | :--- |
| **Workplace Shell & Auth** | `DashboardShell.tsx`, `PortalShell.tsx`, `/signin/page.tsx`, `MeetingCard.tsx` | Sticky header (`Ctrl+K` jump), `80px` rail, Settings modal, optional `/signin` sign-up/in + demo fallback |
| **Scheduling & Calendar** | `ScheduleMeetingModal.tsx`, `/calendar`, `/schedule` | Quick-to-full two-column Zoom options, 5/7-day calendar grid with slot pre-fill, `zoom:meetings-updated` event bus |
| **Real-Time Media & Captions** | `useWebRTC.ts`, `useMeetingMedia.ts`, `useMeetingDevices.ts`, `useMeetingCaptions.ts` | Glare-free offer arbitration, TURN-ready ICE, `forceDisable()` hooks, `5s` timeout guard, continuous Web Speech capture, `AudioContext` speaking ring |
| **Screen Share & Client NLP** | `ScreenShareStage.tsx`, `WhiteboardModal.tsx`, `meetingNlp.ts`, `MeetingOverflowMenu.tsx` | Shared screen/whiteboard viewer + normalized vector `AnnotationOp` canvas; multilingual normalization, Levenshtein takeaways & AI summary `.txt` export |
| **Signaling & Rooms** | `backend/app/routers/ws.py` (`RoomManager`) | Room-scoped WebSocket relay for SDP/ICE, host controls, captions, annotations, reactions, recording alerts, 50-message chat replay & disconnect cleanup |
| **REST, Auth & Persistence** | `config.py`, `main.py`, `database.py`, `models.py`, `crud.py`, `routers/auth.py`, `routers/meetings.py` | Env-driven `ALLOWED_ORIGINS`/`FRONTEND_URL`/`DATABASE_URL`/`RECORDINGS_DIR`, `scrypt` sessions, 3-layer Router -> CRUD -> ORM boundary, `/recordings` static files |

---

<a id="hld"></a>
## 🏗️ 4. Engineering Architecture — High-Level Design (HLD)

### 4.1 🌐 System Topology

```mermaid
flowchart TB
    subgraph Client["Next.js 16.5 Client (Vercel / localhost:3000)"]
        UI["App Router Pages & UI Components"]
        Hooks["Media, Captions & NLP Hooks (useWebRTC, useMeetingMedia, useMeetingCaptions, meetingNlp)"]
        MediaAPIs["Browser APIs (getUserMedia, getDisplayMedia, SpeechRecognition, MediaRecorder, Canvas, AudioContext)"]
        UI <--> Hooks
        Hooks <--> MediaAPIs
    end

    subgraph Peers["Remote Browser Clients"]
        PeerBrowser["Guest / Co-Participant WebRTC Peer"]
    end

    subgraph Server["FastAPI Backend (Railway / Render / Docker :8000)"]
        REST["Meetings & Auth REST Routers (/api/meetings/*, /api/auth/*)"]
        WS["RoomManager WebSocket Relay (/ws/meetings/{code})"]
        Static["StaticFiles Mount (/recordings)"]
        CRUD["Business Logic & Lifecycle Rules (crud.py)"]
        REST --> CRUD
    end

    subgraph Storage["Persistence Layer (/data volume or local disk)"]
        DB[("SQLite (zoom_clone.db) - PRAGMA foreign_keys=ON")]
        Disk[("Persistent Disk (RECORDINGS_DIR/*.webm)")]
    end

    UI -->|"HTTP/JSON + Bearer Token"| REST
    UI <-->|"Signaling, Captions, Host Controls, Annotations (wss://)"| WS
    MediaAPIs -->|"POST FormData (.webm)"| REST
    UI -->|"Playback / Download"| Static
    CRUD -->|"SQLAlchemy 2.0 ORM"| DB
    REST -->|"Write Bytes"| Disk
    Static -->|"Read Bytes"| Disk
    MediaAPIs <-->|"RTP Audio, Video & Screen Tracks (STUN + TURN P2P)"| PeerBrowser
    WS -.->|"SDP, ICE, Media State, Host Events & Captions"| PeerBrowser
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

### 4.3 📤 Collaborative Screen Share, Annotation Permission & Recovery Flow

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
    WS-->>Viewer: Switch Gallery -> Remote ScreenShareStage Viewer
    Sharer->>WS: Click "Allow Annotate" -> annotate-permission (allow=true)
    WS-->>Viewer: Unlock Annotate Pencil & Floating Toolbar
    Viewer->>WS: Draw stroke -> annotate-op (normalized 0..1 coords)
    WS-->>Sharer: Render remote viewer stroke on Sharer Canvas
    Sharer->>UI: Click "Stop Share" (or Browser Track onended fires)
    UI->>WS: Send annotate-permission (allow=false) + whiteboard-state (active=false)
    WebRTC->>WebRTC: sender.replaceTrack(cameraVideoTrack)
    WebRTC->>WS: Send webrtc-media-state (sharingScreen=false)
    WS-->>Viewer: Revert Presentation View -> Gallery / Speaker Grid
```

### 4.4 📂 Repository Structure

```text
ZOOM/
├── AGENTS.md                            # Project requirements & engineering conventions
├── docs/
│   └── screenshots/                     # Verified screenshots embedded in README
├── docker-compose.yml                   # Local / VPS container stack with persistent volume
├── backend/
│   ├── app/
│   │   ├── config.py                    # Env-driven CORS, FRONTEND_URL, DATABASE_URL & RECORDINGS_DIR
│   │   ├── main.py                      # FastAPI app, CORS, StaticFiles(/recordings), lifespan seed
│   │   ├── database.py                  # SQLAlchemy engine (SQLite FK PRAGMA / Postgres-compatible)
│   │   ├── models.py                    # ORM models: User, Account*, Meeting, Participant, Recording
│   │   ├── schemas.py                   # Pydantic v2 validation + computed invite_link
│   │   ├── crud.py                      # Business logic, 10-digit code generator, PMI reopen, owner checks
│   │   ├── seed.py                      # Startup demo seeding (Alex Johnson + 10 sample rooms)
│   │   └── routers/
│   │       ├── auth.py                  # /api/auth/* (scrypt signup, signin, bearer me, signout)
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
        │   ├── signin/page.tsx          # Optional account Sign In / Sign Up & demo continuation
        │   ├── calendar/page.tsx        # 5/7-day Calendar grid + Schedule modal trigger
        │   ├── schedule/page.tsx        # Direct expanded two-column Scheduler route
        │   ├── chat/page.tsx            # LocalStorage chat channels
        │   ├── contacts/page.tsx        # LocalStorage directory + instant call
        │   └── meeting/[code]/page.tsx  # Meeting room, Waiting Room, Host controls, WebRTC & Takeaways
        ├── components/
        │   ├── DashboardShell.tsx       # 64px top header, Ctrl+K search, 80px sticky rail, Settings
        │   ├── PortalShell.tsx          # Shared navigation shell helpers & profile popover
        │   ├── ClockCard.tsx            # Hydration-safe live clock & date
        │   ├── MeetingActions.tsx       # Quick action tiles + shortcut cards
        │   ├── MeetingList.tsx          # Dismissible banner, toolbar & Upcoming/Recent feed
        │   ├── MeetingCard.tsx          # Upcoming/Recent meeting card item
        │   ├── JoinMeetingModal.tsx     # Zoom-style Join modal + ID/link normalizer
        │   ├── ScheduleMeetingModal.tsx # Compact & Complete two-column Schedule form/modal
        │   ├── ScreenShareStage.tsx     # Shared screen/whiteboard stage + synced Canvas annotator
        │   ├── MeetingCameraPreview.tsx # Aspect-preserving self-view + PiP compact mode
        │   ├── MeetingMediaControl.tsx  # Audio/Video button + device chevron popover wrapper
        │   ├── MeetingDeviceSelect.tsx  # Hardware microphone/camera/speaker selector
        │   ├── MeetingOverflowMenu.tsx  # Bottom toolbar More menu (Captions, Whiteboards, Settings)
        │   ├── MeetingSettings.tsx      # Multi-tab meeting preferences modal
        │   ├── HostToolsPanel.tsx       # Synced security toggles (Waiting Room, Lock, Chat, Rename)
        │   ├── WhiteboardModal.tsx      # Standalone modal whiteboard
        │   └── WorkspacePanel.tsx       # Shared 2-column layout primitives
        ├── lib/
        │   ├── api.ts                   # Normalized API_BASE + WS helper + auth/meeting REST calls
        │   ├── meetingNlp.ts            # Zero-API multilingual normalization, Levenshtein & AI summary export
        │   ├── useMeetingCaptions.ts    # Continuous Web Speech API capture & fallback management
        │   ├── useWebRTC.ts             # Peer mesh manager, TURN config, glare tie-breaker & replaceTrack
        │   ├── useMeetingMedia.ts       # Camera/mic acquisition with forceDisable() & failure reasons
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
    USERS ||--o| ACCOUNT_CREDENTIALS : secures
    USERS ||--o{ ACCOUNT_SESSIONS : authenticates
    USERS ||--o| ACCOUNT_PERSONAL_ROOMS : owns_pmi
    USERS ||--o{ MEETINGS : hosts
    USERS ||--o{ PARTICIPANTS : joins_as_known_user
    MEETINGS ||--o| ACCOUNT_PERSONAL_ROOMS : backs
    MEETINGS ||--o{ PARTICIPANTS : tracks
    MEETINGS ||--o{ RECORDINGS : stores

    USERS {
        int id PK
        string name "NOT NULL (max 100)"
        string email UK "UNIQUE NOT NULL (max 255)"
        string avatar_url "NULL"
        datetime created_at "UTC DateTime"
    }

    ACCOUNT_CREDENTIALS {
        int user_id PK,FK "-> users.id ON DELETE CASCADE"
        string salt "VARCHAR(32) hex"
        string password_hash "VARCHAR(64) scrypt hex"
    }

    ACCOUNT_SESSIONS {
        string token_hash PK "SHA-256 hex"
        int user_id FK "-> users.id ON DELETE CASCADE"
        int expires_at "Unix timestamp (12h TTL)"
    }

    ACCOUNT_PERSONAL_ROOMS {
        int user_id PK,FK "-> users.id ON DELETE CASCADE"
        int meeting_id UK,FK "-> meetings.id ON DELETE CASCADE"
    }

    MEETINGS {
        int id PK
        string meeting_code UK "VARCHAR(11), UNIQUE, INDEXED"
        string title "NOT NULL (max 200)"
        text description "NULL"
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
    scheduled --> live : Host starts or first participant joins
    live --> ended : Host calls POST /api/meetings/{code}/end
    ended --> live : Host reopens Personal Meeting Room (9238462779)
    ended --> [*] : Instant / Scheduled meeting remains archived
```

- **🛡️ Participant Admission Guard**: Non-host joins in `crud.join_meeting()` default to `status="waiting"`, while matching the host identity yields `role="host", status="admitted"`.
- **📷 Media Acquisition Gating**: On the client (`frontend/src/app/meeting/[code]/page.tsx`), `mediaReady` stays `false` while `isWaitingGuestValue` is `true`, ensuring waiting guests do not acquire hardware cameras/microphones or start WebRTC peer connections until admitted.

### 5.3 🔌 REST & WebSocket Contract (`backend/app/routers/`)

#### 🌐 HTTP Endpoints (`auth.py` & `meetings.py`)

| Method | Path | Status | Behavior & Error Handling |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | `200` | Liveness check (`{"status": "ok"}`) |
| `POST` | `/api/auth/signup` | `201`/`409` | Creates `User`, salted `scrypt` `AccountCredential`, and 12h bearer `AccountSession` |
| `POST` | `/api/auth/signin` | `200`/`401` | Verifies `scrypt` digest via `hmac.compare_digest` and returns session token |
| `GET` | `/api/auth/me` | `200`/`401` | Returns current authenticated user profile for bearer token |
| `POST` | `/api/auth/signout` | `204` | Deletes session token row cleanly |
| `POST` | `/api/meetings/instant` | `201` | Generates unique 10-digit code (20 collision retries), inserts host row, sets `status="live"` |
| `POST` | `/api/meetings/schedule` | `201` | Validates `MeetingSchedule` (`duration_minutes` `5..480`), inserts `status="scheduled"` |
| `GET` | `/api/meetings/upcoming` | `200` | Returns future `scheduled` meetings ordered by `scheduled_at ASC` |
| `GET` | `/api/meetings/recent` | `200` | Returns `ended` meetings ordered by `ended_at DESC, created_at DESC` |
| `POST` | `/api/meetings/personal` | `200` | Returns/creates reusable Personal Meeting Room for signed-in user or default PMI |
| `GET` | `/api/meetings/{code}` | `200`/`404` | Normalizes `-` and whitespace before lookup (`404` if unknown) |
| `POST` | `/api/meetings/{code}/join` | `201`/`400` | Reopens ended PMI for host, rejects other ended meetings (`400`), creates `Participant` row |
| `POST` | `/api/meetings/{code}/start` | `200` | Starts/reopens room as authenticated/default host |
| `GET` | `/api/meetings/{code}/participants` | `200` | Lists participants for the given meeting code |
| `PATCH` | `/api/meetings/{code}/mute-all` | `200` | Owner-checked; sets `is_muted=True` for all non-host participants |
| `PATCH` | `/api/meetings/{code}/participants/{participant_id}/admit` | `200` | Owner-checked; transitions `status="admitted"` for waiting participant |
| `PATCH` | `/api/meetings/{code}/participants/{participant_id}/rename` | `200` | Updates participant `display_name` (owner-checked when target is host) |
| `DELETE` | `/api/meetings/{code}/participants/{participant_id}` | `204` | Owner-checked; deletes participant row |
| `POST` | `/api/meetings/{code}/end` | `200` | Owner-checked; sets `status="ended"`, `ended_at`, and closes open `left_at` timestamps |
| `POST` | `/api/meetings/{code}/recordings` | `201` | Writes uploaded `.webm` blob to `RECORDINGS_DIR` and stores `Recording` metadata |
| `GET` | `/api/meetings/{code}/recordings` | `200` | Lists stored recordings newest-first (`file_url` served via `/recordings/*`) |

*(Static routes `/upcoming`, `/recent`, `/personal` are registered ahead of dynamic `/{code}` in `meetings.py` to prevent path-parameter shadowing.)*

#### ⚡ WebSocket Protocol (`WS /ws/meetings/{code}?participant_id=...`)

| Message `type` | Direction | Payload Highlights | Purpose |
| :--- | :---: | :--- | :--- |
| `register-participant` | C -> S | `participantId` | Binds socket to DB guest `id` for automatic cleanup on disconnect |
| `chat` | C -> S -> Room | `sender`, `text` | Recorded in `RoomManager.chat_history` (last 50 messages replayed on connect) & broadcast |
| `participant-joined` / `-admitted` / `-removed` / `-renamed` | C -> S -> Room | `participantId`, `displayName?` | Triggers instant `getParticipants()` sync and kicks removed participant to `/` |
| `mute-all` / `ask-all-unmute` / `host-settings` | Host -> Room | `settings?` | Broadcasts & enforces `forceDisable()` mic/cam locks, chat/rename permissions, and unmute requests |
| `reaction` | Peer -> Room | `senderId`, `sender`, `emoji`, `label` | Displays animated reaction emoji + sender pill across all participants |
| `recording-state` / `whiteboard-state` | Peer -> Room | `active`, `by` / `sharerName` | Alerts room with **`● REC`** badge/toast or opens shared whiteboard stage for viewers |
| `annotate-op` / `annotate-permission` | Peer <-> Room | `op` (normalized `0..1`), `allow` | Syncs pen/stamp/eraser/clear operations and toggles remote viewer drawing access |
| `caption` | Peer -> Room | `sender`, `text`, `isFinal`, `lang` | Broadcasts speaker-attributed normalized live subtitles and populates room Transcript/Takeaways |
| `meeting-ended` | Host -> Room | — | Terminates call cleanly and redirects all clients to `/` |
| `webrtc-hello` / `-reply` / `-offer` / `-answer` / `-ice` / `-media-state` / `-bye` | Peer <-> Target/Room | `from`, `to?`, `sdp`, `candidate`, flags | Deterministic glare-free P2P discovery, SDP/ICE exchange, media state sync, and teardown |

### 5.4 🛡️ Core WebRTC Signaling Invariants (`frontend/src/lib/useWebRTC.ts`)

1. **Deterministic Glare Avoidance (`myId > msg.from`)**: Both sides exchange `webrtc-hello` / `webrtc-hello-reply` with UUID `peerId`s, and strictly only the lexicographically greater peer creates the SDP offer — preventing dual-offer glare and `"Failed to set local answer sdp: Called in wrong state: stable"`.
2. **Transceiver & M-Line Order Stability**: The offerer always initializes fixed `(audio, video)` `sendrecv` transceivers once. The answerer applies `setRemoteDescription(offer)` **before** calling `attachLocalTracksToTransceivers()` (`replaceTrack()`), eliminating `InvalidAccessError: order of m-lines in subsequent offer doesn't match`.
3. **ICE Candidate Buffering & TURN Fallback**: Early `webrtc-ice` candidates arriving before `remoteDescription` are buffered in `pendingIceRef` (bounded at 64 per peer); `buildIceServers()` layers `NEXT_PUBLIC_TURN_*` / `NEXT_PUBLIC_ICE_SERVERS` onto Google STUN for cross-network NAT traversal.
4. **Zero-Renegotiation Screen Switching**: Swapping `localVideoStream` between `camera.stream` and `screenStream` updates transceivers in-place via `sender.replaceTrack()` and broadcasts `sharingScreen` over `webrtc-media-state`.

### 5.5 🧠 Zero-Cost Client-Side NLP & AI Summary Pipeline (`frontend/src/lib/meetingNlp.ts`)

1. **Multilingual Normalization (`normalizeTranscriptText`)**: Converts Devanagari digits (`०–९` → `0–9`), decouples attached units (`2kg` → `2 kg`), replaces English/Hindi/Hinglish number words (`ek`, `chaar`, `पाँच`, `das`, `bees`), and removes conversational fillers (`um`, `uh`, `basically`, `bhaiya`, `matlab`, `likho`).
2. **Clause Splitting & Fuzzy Intent Classification**: Splits speech on English/Hindi conjunctions (`and`, `aur`, `और`, `then`, `phir`), applies phonetic normalization (`stripDevanagariMatras`, `ph -> f`, `z -> s`), and uses Levenshtein similarity (`>= 0.75`) to classify **Decisions**, **Action Items**, and **Questions & Blockers**.
3. **Extractive AI Summary & Fuzzy Deduplication (`extractMeetingTakeaways`, `formatTakeawaysText`)**: Drops greetings via multilingual `STOP_WORDS`, merges near-duplicates (`stringSimilarity >= 0.78`), scores clauses via **Term Frequency (TF) + intent weights + numeric/timeline presence**, extracts top **6 Key Topics**, and exports a structured executive `.txt` brief containing only essential meeting details.

---

<a id="trade-offs"></a>
## ⚖️ 6. Architectural Trade-Offs & Production Scaling Roadmap

| Component | Current Choice (Local & Single-Node) | Known Limitation | Production Migration Path |
| :--- | :--- | :--- | :--- |
| **📡 Media Topology** | Client-side WebRTC P2P Mesh (`STUN` + optional `TURN`) | Upstream bandwidth scales `O(N-1)` per peer (~2–6 users optimal) | Swap P2P `RTCPeerConnection` transport for a Selective Forwarding Unit (e.g., **LiveKit** or **mediasoup**) and mint room tokens in FastAPI |
| **🔌 WebSocket Fan-Out** | In-memory `RoomManager` (`dict[str, set[WebSocket]]`, `--workers 1`) | Bound to single Uvicorn worker memory | Replace in-memory `rooms`/`chat_history` with **Redis Pub/Sub** across horizontally scaled ASGI pods |
| **🗄️ Database & Migrations** | SQLite + `Base.metadata.create_all` + `PRAGMA foreign_keys=ON` | Single-writer file lock under heavy concurrent writes | Point `DATABASE_URL` to **PostgreSQL** (`psycopg`/`asyncpg`) with versioned **Alembic** migrations |
| **⏺️ Recording Pipeline** | Browser `MediaRecorder` -> `POST .../recordings` -> `RECORDINGS_DIR` | Depends on host browser tab uptime; single-volume disk | Upload chunks to **S3 / R2 / GCS** pre-signed URLs or run headless **SFU Egress** workers |
| **🧠 Transcription & AI** | Browser Web Speech API + client-side extractive NLP | Speech capture availability depends on desktop Chromium (`Chrome`/`Edge`); extractive rather than abstractive | Add an optional backend **Whisper / Gemini** route with `meetingNlp.ts` retained as instant zero-cost offline fallback |
| **🔐 Identity & Auth** | Salted `scrypt` hashes + 12h bearer sessions + demo user fallback | Tokens stored client-side per session | Upgrade to HTTP-only refresh cookies or **OAuth2 / OIDC** SSO |

### 📌 Scope Notes
- `MeetingOut.invite_link` in `backend/app/schemas.py` reads `FRONTEND_URL` from `backend/app/config.py` (defaulting to `http://localhost:3000`; `window.location.origin` is used when copying invite links on the frontend).
- Interactive OS screen picking (`navigator.mediaDevices.getDisplayMedia`) and Web Speech API captions depend on desktop Chromium browser permissions and capabilities (Chrome/Edge recommended for cloud/local speech services).
- `/chat` and `/contacts` pages persist demo collections in browser `localStorage` via `useLocalCollection` while escalating directly into live backend meetings.

---

<a id="quick-start"></a>
## 🚀 7. Quick Start & Production Deployment

Open the profile menu and choose **Sign in or create an account** (`/signin`) to try optional `scrypt`-backed accounts, or click **Continue as demo user** for immediate access to the seeded **Alex Johnson** workspace. Signed-in users own the meetings they create and receive a reusable Personal Meeting Room.

### 📦 Prerequisites
- **Node.js 20+** and `npm`
- **Python 3.12+** (with virtual environment at `backend/.venv`)

### 1. Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000 --env-file .env
```

*(Omit `--env-file .env` to use built-in localhost defaults.)*
- On startup (`lifespan` in `backend/app/main.py`), SQLAlchemy creates tables (`Base.metadata.create_all`) and runs `seed_database()` (`backend/app/seed.py`) if empty:
  - Default user: **Alex Johnson** (`alex.johnson@zoomclone.local`)
  - **4** upcoming scheduled meetings, **5** historical ended meetings, and **1** reusable Personal Meeting Room (`9238462779`).
- Interactive Swagger / OpenAPI docs: `http://localhost:8000/docs` · Health: `GET http://localhost:8000/api/health`

### 2. Start the Next.js Frontend (`http://localhost:3000`)

```powershell
cd frontend
npm run dev
```

### 3. Build, Lint & Syntax Verification

```powershell
# Frontend ESLint, TypeScript check & production Turbopack build
cd frontend
npm run lint
npx tsc --noEmit
npm run build

# Backend syntax verification
cd ..\backend
.\.venv\Scripts\python -m py_compile app\config.py app\main.py app\models.py app\schemas.py app\crud.py app\routers\auth.py app\routers\meetings.py app\routers\ws.py
```

### 4. Deploy to Production (`Vercel + Railway/Render` or `Docker Compose`)

- **Option A — Vercel (Frontend) + Railway / Render (Backend)**:
  1. Deploy `backend/Dockerfile` as an always-on single-worker Web Service (`--workers 1` keeps in-memory WebSocket rooms consistent), mount a persistent volume at `/data`, and configure variables per [`backend/.env.example`](backend/.env.example):
     - `FRONTEND_URL=https://your-app.vercel.app`
     - `ALLOWED_ORIGINS=https://your-app.vercel.app`
     - `DATABASE_URL=sqlite:////data/zoom_clone.db`
     - `RECORDINGS_DIR=/data/recordings`
  2. Deploy `frontend/` to Vercel and set variables per [`frontend/.env.example`](frontend/.env.example):
     - `NEXT_PUBLIC_API_URL=https://your-backend-service.example` (`https://` automatically upgrades signaling WebSockets to `wss://`)
     - `NEXT_PUBLIC_TURN_URL`, `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL` — or a single-line JSON `NEXT_PUBLIC_ICE_SERVERS` array (recommended for internet calls across strict NAT/firewalls)
- **Option B — Docker Compose (Single VPS + Caddy/Nginx HTTPS)**:
  ```powershell
  docker compose up --build -d
  ```
  Both SQLite (`zoom_clone.db`) and `.webm` recordings persist cleanly inside the `zoom_data` volume at `/data`.

</keshavBhatnagar>
