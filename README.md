<keshavBhatnagar>

<div align="center">

<h1>🎥 ZOOM · Video Conferencing Workspace</h1>

<p>
  <strong>Start a meeting, bring in a guest, and finish with an AI-condensed summary of what happened.</strong><br />
  A browser-based Zoom Workplace clone built for the Scaler SDE Fullstack Assignment — pairing a seeded zero-login demo workspace with optional <code>scrypt</code> accounts, real-time WebRTC/WebSocket rooms, collaborative annotation, and zero-API-cost live subtitles.
</p>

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
  <img src="https://img.shields.io/badge/Client_NLP-Zero--API_Takeaways-7C3AED?style=for-the-badge" alt="Zero-API Client NLP Takeaways" />
</p>

<p>
  <img src="https://img.shields.io/badge/Live_Demo-Vercel_%2B_Railway-10B981?style=flat-square" alt="Live Demo" />
  <img src="https://img.shields.io/badge/Waiting_Room-Zero--Polling_Admit-0E71EB?style=flat-square" alt="Waiting Room" />
  <img src="https://img.shields.io/badge/Screen_Share-Synced_Annotate-FF742E?style=flat-square" alt="Synced Annotate" />
  <img src="https://img.shields.io/badge/Captions-EN_%7C_HI_%7C_Hinglish-8B5CF6?style=flat-square" alt="Multilingual Captions" />
  <img src="https://img.shields.io/badge/Auth-Scrypt_%2B_Bearer-059669?style=flat-square" alt="Scrypt Auth" />
  <img src="https://img.shields.io/badge/Author-keshavBhatnagar-111827?style=flat-square" alt="Author keshavBhatnagar" />
</p>

<p>
  <a href="https://zoom-two-mu.vercel.app/">🚀 Open Live Frontend</a> ·
  <a href="https://github.com/Keshav-Bhatnagar/ZOOM">📦 GitHub Repository</a> ·
  <a href="#run-it-from-a-clean-checkout">⚡ Run Locally</a> ·
  <a href="#verification-and-assignment-coverage">✅ Scorecard &amp; Checks</a>
</p>

</div>

| If you have… | Start here | What you can see |
| --- | --- | --- |
| ⏱️ **90 seconds** | [Run the host-and-guest demo](#the-90-second-demo) | Create a room, admit a guest, and watch the meeting move to Recent. |
| 🧭 **5 minutes** | [Walk through the product](#home-and-navigation) | Explore screenshots, scheduling, live room controls, and responsive sheets. |
| 🏗️ **An architecture interview** | [Follow an invite across the stack](#meeting-lifecycle-and-join-sequence) | Trace identity, admission, signaling, media, and SQLite state in one flow. |
| 💻 **A clean checkout** | [Start both services](#run-it-from-a-clean-checkout) | Boot FastAPI + Next.js, then run the [verification checklist](#verification-and-assignment-coverage). |

**🎯 Product** · [🚀 90-second demo](#the-90-second-demo) | [🏠 Home](#home-and-navigation) | [🔐 Accounts](#accounts-and-participant-identity) | [🔗 Start &amp; Join](#start-join-and-reuse-a-room) | [📅 Schedule &amp; Calendar](#scheduling-and-calendar) | [🎥 Live Room](#inside-a-live-meeting) | [🖍️ Share &amp; Record](#screen-sharing-whiteboard-and-recording) | [🧠 Captions &amp; AI Summary](#captions-transcript-and-takeaways) | [💬 Chat &amp; Contacts](#chat-contacts-and-local-notes) | [🖼️ Gallery](#product-gallery)

**⚙️ Engineering** · [⚡ Run locally](#run-it-from-a-clean-checkout) | [🏗️ Architecture](#architecture-and-source-map) | [🗄️ SQLite schema](#sqlite-schema-and-persistence) | [🔄 Join sequence](#meeting-lifecycle-and-join-sequence) | [🔌 HTTP contracts](#http-api-contracts) | [📡 WebSocket protocol](#websocket-room-protocol) | [🎙️ Media &amp; NLP](#media-capture-and-collaboration) | [🛡️ Identity &amp; access](#identity-access-and-scope) | [☁️ Deploy](#configuration-and-deployment) | [✅ Verify &amp; Score](#verification-and-assignment-coverage)

---

<a id="product"></a>
## 🎯 Product

The workspace links three workflows across the meeting lifecycle. Before a meeting, the host can schedule it on a weekly calendar or launch one immediately. During the call, the host governs admission and permissions while participants talk, share screens/whiteboards, annotate, react, and capture captions. After the call, the meeting moves into **Recent** and participants leave with an **AI-condensed summary** of key decisions, actions, and notes.

| Persona | What they need | How the app supports it |
| --- | --- | --- |
| 🧑‍💼 **Host** | Start a call quickly, share a route into it, and control admission. | **New Meeting**, reusable **Personal Room**, generated invite links, **Participants**, and **Host tools**. |
| 🙋 **Guest** | Enter the right meeting with a recognizable name. | Join by ID or URL, confirm display name when signed out, wait cleanly in the lobby until admitted. |
| 📅 **Organizer** | Put a meeting on a calendar and find it later. | Scheduling with start/end/duration, **Upcoming** list, and **Work week / Full week** calendar grid. |
| 🧪 **Evaluator** | Try the core flows without creating accounts or setting up data first. | Seeded default workspace (`Alex Johnson`), 10 sample meetings, and a reproducible two-browser demo. |

<a id="the-90-second-demo"></a>
### 🚀 The 90-second demo

1. **Open Home** in a desktop browser. The seeded workspace works immediately. To test accounts, use the profile menu to sign up first.
2. **Click New meeting.** The browser enters the room as host. Open the meeting information at the top and copy its guest invite link.
3. **Open the invite in a private window or a second browser.** Enter a name such as *Demo Guest* and join. The second window shows that the host needs to admit you.
4. **Return to the host and open Participants → Admit.** If the toolbar is narrow, find Participants under **More**. With permission granted, test audio in both directions. Use headphones during a same-device demo to avoid feedback.
5. **Open Chat**, send a short message, and use **React**. Then choose **End → End Meeting for All** and check **Recent** on the host’s dashboard.

<details>
<summary><strong>Second demo · Schedule a meeting and see it persist</strong></summary>

1. On Home, click **Schedule**, enter a topic, and choose a future start and end. Leave at least 15 minutes between them.
2. Save. Check the confirmation for the meeting ID, duration, and invite.
3. Return to Home and find the topic under **Upcoming**. Open **Calendar** and navigate to the scheduled time.
4. Reload the page. The same topic and ID should remain because the schedule was saved in SQLite.
5. Start the scheduled meeting from its owner’s workspace. A guest using the invite follows the normal waiting-room flow.

</details>

<details>
<summary><strong>Third demo · Verify identity by using the same display name twice</strong></summary>

1. Start a meeting in the demo workspace as Alex Johnson, or sign up and create a meeting under a new account.
2. In a signed-out window, enter the exact same name when joining by code or invite.
3. Check the host’s Participants panel. The first participant is the host. The second is a separate guest in the waiting room, even though the names match.
4. For a signed-in guest, repeat the invitation after signing in with a different account. The room uses that account’s display name automatically.

</details>

<a id="home-and-navigation"></a>
### 🏠 Home and navigation

![Home with a local clock, meeting shortcuts, and the Upcoming list](docs/screenshots/home-dashboard.png)

Home prioritizes **New meeting**, **Join**, and **Schedule** so a user can pick an action without opening the calendar. The local clock supplies date and time context. The agenda provides **Upcoming** and **Recent** views, meeting counts, meeting IDs, and a route into the calendar. It communicates loading, empty, and failed fetch states and offers retry on failure.

The workspace shell includes Home, Chat, Calendar, Contacts, More, and Settings or meeting preferences, depending on screen size. The top bar offers meeting search using **Ctrl+K** or **Cmd+K**, global Join and Schedule entry points, and the account menu. The dashboard shortcuts lead to Personal Room, Calendar, and notes. Profile, time, ID, duration, title, and participant count answer common questions without requiring the user to enter a room.

| Area | What it shows | What to try |
| --- | --- | --- |
| **Upcoming** | Future scheduled meetings for the current workspace | Schedule a meeting and watch for the new card. |
| **Recent** | Ended meetings from the current workspace | End a call for everyone, then look for its history entry. |
| **Search** | Matching meetings and quick navigation | Use a title or formatted meeting ID. Search works against the lists fetched for the workspace. |
| **Profile** | Account name and initials when signed in, or the seeded demo profile | Sign in, sign out, start Personal Room, or open meeting preferences. |
| **Calendar** | Meetings placed on a local weekly grid | Jump to a date, switch week views, or choose an hour to schedule. |

<a id="accounts-and-participant-identity"></a>
### 🔐 Accounts and participant identity

The assignment’s core workflows work with a default user. The app therefore offers three paths with different responsibilities.

| Entry path | Name shown in the room | Role and access |
| --- | --- | --- |
| **Continue as demo user** | Alex Johnson on host flows | Uses the seeded workspace to create and host meetings. |
| **Sign in or create an account** | The account’s display name and initials | Hosts meetings owned by that account. Joins another owner’s room as a guest. |
| **Join without an account** | Name entered in the join dialog or pre-join form | Joins as a guest; sharing the host’s display name carries no host privileges. |

The optional account flow lives at [`/signin`](http://localhost:3000/signin) when running locally. Enter an email and password to sign in, or add a display name to sign up. A new password requires at least 12 characters. The current tab retains the session; sign-out revokes it and returns you to the demo workspace. Signed-in users have their own scheduled and recent meeting lists and a reusable Personal Room.

A role is an attribute of the participant record, backed by meeting ownership for host actions. The account name answers “who is speaking?” The role answers “who can admit guests or end this meeting?” Two participants can show the same name while remaining separate participants.

<a id="start-join-and-reuse-a-room"></a>
### 🔗 Start, join, and reuse a room

| Join Meeting Dialog | Personal Room & Quick Actions |
| :---: | :---: |
| ![Join dialog with an input for a meeting ID or invite](docs/screenshots/join-modal.png) | **New meeting**, **Join**, and reusable **Personal Room** (`923 846 2779`) routes stay synced with SQLite meeting state. |

**New meeting.** Use the primary action to start an instant meeting and enter as its host. The server assigns a unique 10-digit ID. The room information includes a shareable invite; share that link or the ID with guests. The New meeting options also provide a screen-share-first entry and a Personal Meeting ID shortcut.

**Join.** Paste a meeting ID or a link that contains the meeting code. Formatted IDs can include spaces or hyphens. Signed-out participants provide a name. Signed-in participants use their account name. Invalid codes or ended meetings return a message. For a waiting guest, the host can see the request and choose Admit or Remove. Audio and video capture for the guest starts after admission and follows their device preferences.

**Personal Room.** Reuse a stable meeting ID instead of generating a different one for each recurring conversation. The demo workspace has a seeded Personal Room. A signed-in account receives its own on first use. Ending the session closes the current call; the owner can reopen Personal Room later with the same ID. Other ended meetings stay in Recent.

**Leave and end.** Leaving releases your local meeting media and keeps the meeting alive for others. **End Meeting for All** changes the meeting state, notifies the connected clients, and places the meeting in Recent.

<a id="scheduling-and-calendar"></a>
### 📅 Scheduling and calendar

| Compact Schedule Modal | Complete Two-Column Options |
| :---: | :---: |
| ![Compact scheduler with date and time fields](docs/screenshots/schedule-compact.png) | ![Scheduler showing advanced controls alongside core fields](docs/screenshots/schedule-advanced.png) |

The scheduler is available as a dashboard dialog and a standalone `/schedule` route. In the compact view, enter a **topic** and choose a **start and end date/time**. The form calculates the **duration**, validates that the meeting starts in the future, and rejects an interval under 15 minutes. A successful save shows the generated ID and invite; the dashboard agenda and calendar refresh through the meeting update event.

The calendar uses a mini-month picker, previous and next week navigation, a Today shortcut, work-week and full-week views, and meeting status filters. Meeting blocks use the displayed start time and duration. Clicking an hourly slot opens the scheduler prefilled to that slot. Time inputs are interpreted in the browser’s local timezone for submission.

<details>
<summary><strong>What the advanced scheduling fields currently do</strong></summary>

The form captures the core schedule. The API can store an optional `description`, and the current UI uses it for a summary of selected options. **The scheduler has no separate free-text description field.**

Repeat, invitee text, Personal Meeting ID selection, and passcode choices can appear as metadata in the description. Saving a meeting still generates its own ID. The advanced controls include settings that are UI or metadata only, such as recurrence, passcode enforcement, invite delivery, calendar-provider sync, encryption presets, and automatic recording. Use the live room controls for actual in-meeting moderation. Use the public invite link to deliver an invite.

</details>

<a id="inside-a-live-meeting"></a>
### 🎥 Inside a live meeting

| Two-Participant Gallery & Participants Drawer | Participants More Menu & Chrome |
| :---: | :---: |
| ![Host meeting view in the gallery layout](docs/screenshots/meeting-host-gallery.png) | ![Participant panel and meeting controls](docs/screenshots/meeting-participants-menu.png) |

The room places video and audio first, with details and moderation reachable from the toolbar or side panels. On narrow screens the workspace chrome recedes, the side panel fits the meeting as a bottom sheet, and overflow depends on available toolbar width—including when a panel is open on desktop.

| Icon | Control | What it does | Where to look |
| :---: | --- | --- | --- |
| 🎙️ | **Audio** | Mute or unmute, choose an input and speaker, test sound or check microphone level in settings | Audio button and its options chevron |
| 📹 | **Video** | Start or stop the camera, choose a camera, mirror or soften the local preview | Video button and its options chevron |
| 👥 | **Participants** | See hosts and guests, open the waiting list, invite, mute all, remove, or rename inline | Toolbar or **More → People** |
| 💬 | **Chat** | Send text to connected participants in the current room | Toolbar or **More → People** |
| 🎉 | **React** | Broadcast an emoji with your sender badge; preferences control animation and skin tone | Toolbar or **More → People** |
| 🖥️ | **Share** | Pick a tab, window, or display, or open a shared whiteboard | Toolbar |
| ⏺️ | **Record meeting** | Capture local tracks into WebM and alert the entire room with a pulsing `REC` pill | Toolbar or **More → Meeting tools** |
| 🛡️ | **Host tools** | Toggle Waiting Room, Lock, Chat, Video, Unmute self, and Rename self permissions | Toolbar or **More → Meeting tools** |
| ⚙️ | **Preferences** | Show multilingual live captions and open meeting settings | **More → Preferences** |
| 🛑 | **End / Leave** | Leave the room cleanly or end it for everyone as host | Toolbar |

Hosts can admit or remove a guest and mute all guests from the participant panel. Asking guests to unmute sends a prompt. In-room permissions for unmuting, starting video, chatting, and renaming are applied by the meeting clients. Waiting Room and Lock Meeting switches reflect live UI settings; they do not replace server-side enforcement of a durable lock policy.

Gallery and speaker layouts offer different ways to organize the stage. The room can hide self-view. If the camera fails, the tile gives useful feedback and the options menu identifies the issue instead of showing an empty feed. When the browser blocks remote playback, **Enable Audio** asks it to play in response to a click.

<a id="screen-sharing-whiteboard-and-recording"></a>
### 🖍️ Screen sharing, whiteboard, and recording

![Shared screen with annotation tools](docs/screenshots/meeting-screen-share-annotate.png)
**Share a tab or window.** Open **Share → Choose a tab, window, or screen**. The browser provides the selection and permission dialog. The meeting displays the chosen source on its own stage and, on browsers that support capture-focus control, keeps the meeting tab focused. **Stop Share** or the browser’s capture stop button returns the stage to video. The available capture sources depend on the browser and operating system. The share audio option requests audio from the selected source. The room currently sends the separate microphone track to peers.

**Annotate.** Open **Annotate** on the shared stage. The toolbar includes pointer, pen, stamps, spotlight, eraser, color and stroke size, undo, redo, clear, and saving an annotated image. Where participant annotation is enabled, drawing operations can appear on other clients over the same source. Pointer and spotlight movement and undo/redo operate locally; the shared operations include pen/eraser segments, stamps, and clear. A whiteboard uses the same annotation surface without a captured video source.

**Record.** Start and stop recording from the toolbar or More menu. The browser uses the presenter’s local capture or camera and available microphone, broadcasts recording status, then uploads the finished WebM. This is a recording of the initiating client’s selected sources. It does not composite everyone’s video tiles into a cloud recording.

<a id="captions-transcript-and-takeaways"></a>
### 🧠 Captions, transcript, and AI takeaways

![Live captions overlay with EN-US selector and client-side NLP Takeaways drawer](docs/screenshots/meeting-captions-takeaways.png)

Turn on **More → Show captions**. The app asks the browser to transcribe the meeting microphone, displays interim results as they arrive, and associates the words with the speaker. Captions from other participants arrive as text over the room connection when those participants’ own recognizers produce results. Muting stops transcription of the local microphone; incoming captions can still appear.

The caption status distinguishes starting, listening, detected speech, unavailable service, and no input detected. After an utterance the app can ask the engine to finalize its pending words. If using the system-default device, it can retry using the browser’s default microphone path. Where the browser supports on-device recognition and a language pack is available to install, the UI offers setup after eligible failures. The built-in recognition engine determines actual language and device support.

**My Notes → Transcript / Takeaways** lets users work with final caption segments. The available language choices are US English, Indian English, and Hindi. The takeaways feature groups recognizable decisions, action items, questions, and useful details and can export a text brief. It uses rules over the transcript and may miss context when speech recognition produces incomplete or incorrect text.

<a id="chat-contacts-and-local-notes"></a>
### 💬 Chat, contacts, and local notes

- **Workspace Chat (`/chat`)** has named threads, local messages or notes, starred views, and a **Meet Now** action that creates a server-backed meeting. These threads stay in the current browser. In-meeting Chat is a separate live room feature.
- **Contacts (`/contacts`)** supports adding a contact, looking it up by name or email, starring it, and starting a meeting from its detail view. The directory is browser-local.
- **My Notes** in the meeting can store text against a meeting code in the current browser and export it as a text file. Transcript takeaways can be used to start or supplement a note.
- **Device and appearance preferences** include entry defaults, mirroring, noise suppression, reaction presentation, and chat avatars. The controls for microphones, cameras, and speaker routing depend on browser permissions and hardware availability.

<a id="product-gallery"></a>
### 🖼️ Product gallery

All **8 verified UI & live-session screenshots** across the application:

<details>
<summary><strong>🏠 Home · Meeting shortcuts and calendar agenda</strong></summary>

![Home with a local clock, meeting shortcuts, and the Upcoming list](docs/screenshots/home-dashboard.png)

</details>

<details>
<summary><strong>📅 Join and Schedule · Meeting entry, compact form, advanced form</strong></summary>

![Join dialog with an input for a meeting ID or invite](docs/screenshots/join-modal.png)

![Compact scheduler with date and time fields](docs/screenshots/schedule-compact.png)

![Scheduler showing advanced controls alongside core fields](docs/screenshots/schedule-advanced.png)

</details>

<details open>
<summary><strong>🎥 Live room · Gallery, Participants, Annotate &amp; Live NLP Takeaways</strong></summary>

![Host meeting view in the gallery layout](docs/screenshots/meeting-host-gallery.png)

![Participant panel and meeting controls](docs/screenshots/meeting-participants-menu.png)

![Shared screen with annotation tools](docs/screenshots/meeting-screen-share-annotate.png)

![Live captions overlay with EN-US selector and client-side NLP Takeaways drawer](docs/screenshots/meeting-captions-takeaways.png)

</details>

<a id="engineering"></a>
## ⚙️ Engineering

The system has two servers and a browser media plane. Next.js renders and runs the workspace. FastAPI owns meeting lifecycle, account sessions, and the room signaling channel. SQLite stores relational state. Connected browsers exchange media using WebRTC; the FastAPI WebSocket carries signaling and room events.

<a id="run-it-from-a-clean-checkout"></a>
### ⚡ Run it from a clean checkout

**Prerequisites.** Use Node.js 20 or later, npm, and Python 3.12 or later. Use a desktop browser with microphone and camera permissions for the media demo. Local development uses ports **3000** for the frontend and **8000** for the API.

**Terminal 1 · API and SQLite**

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
The default command uses `backend/zoom_clone.db` and `backend/recordings/` relative to that working directory. On a fresh database, the backend creates the schema and seeds four upcoming meetings, five ended meetings with participant history, and one Personal Room. Seed times are relative to first setup; meetings that have since passed stop appearing under Upcoming. Start with a separate database file if you need fresh sample data while preserving your existing history.

Use the backend’s [.env.example](backend/.env.example) as a template if overriding defaults. When using a backend env file, pass it to Uvicorn as `--env-file .env`. On macOS or Linux, use `.venv/bin/python` in place of `.\.venv\Scripts\python.exe`.

**Terminal 2 · Web app**

From the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

The API origin defaults to `http://localhost:8000`. If you already use a frontend `.env` that points to a deployed API, set `NEXT_PUBLIC_API_URL=http://localhost:8000` for the local run and restart the web process. See [frontend/.env.example](frontend/.env.example).

| Local URL | What it verifies |
| --- | --- |
| [Home](http://localhost:3000/) | Browser UI and API-backed meeting agenda |
| [Sign in](http://localhost:3000/signin) | Optional accounts and the demo route |
| [Calendar](http://localhost:3000/calendar) | Weekly schedule and data loads |
| [Health endpoint](http://localhost:8000/api/health) | FastAPI responds with `{"status":"ok"}` |
| [Swagger UI](http://localhost:8000/docs) | Schemas and executable REST requests |
| [OpenAPI JSON](http://localhost:8000/openapi.json) | Machine-readable API contract |

<details>
<summary><strong>Run both services with Docker Compose</strong></summary>

From the repository root:

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f backend frontend
```

The [Compose file](docker-compose.yml) exposes both localhost ports and mounts `zoom_data` at `/data` in the backend. The database defaults to `/data/zoom_clone.db` and recordings to `/data/recordings`. `docker compose down` stops the containers while retaining the named volume. Use the browser-facing API URL in the frontend build arguments; `localhost` inside a container and `localhost` in a browser refer to different environments.

</details>

<a id="architecture-and-source-map"></a>
### 🏗️ Architecture and source map

```mermaid
flowchart LR
    Host["Host browser<br/>Next.js UI"] <-->|"WebRTC media"| Guest["Guest browser<br/>Next.js UI"]
    Host -->|"HTTPS JSON"| API["FastAPI REST<br/>accounts and meetings"]
    Guest -->|"HTTPS JSON"| API
    Host <-->|"WebSocket events and signaling"| Rooms["FastAPI RoomManager<br/>one ASGI worker"]
    Guest <-->|"WebSocket events and signaling"| Rooms
    Host -.->|"ICE discovery and optional relay"| ICE["STUN / TURN"]
    Guest -.->|"ICE discovery and optional relay"| ICE
    API --> DB[("SQLite")]
    Rooms -->|"Participant registration and disconnect cleanup"| DB
    API -->|"WebM uploads and static files"| Disk[("Recordings volume")]
```

| Layer | Why it exists | Implementation |
| --- | --- | --- |
| **Application UI** | Render routes and make browser-only interactions responsive. | Next.js App Router, React, TypeScript, Tailwind CSS, client components for device and room state. |
| **HTTP API** | Provide validated operations for meeting creation, ownership, persistence, and accounts. | FastAPI, Pydantic request and response schemas, SQLAlchemy sessions and CRUD. |
| **Room signaling** | Push short-lived participant changes and negotiation messages to connected browsers. | FastAPI WebSocket at `/ws/meetings/{code}`, with an in-memory room manager. |
| **Media transport** | Carry microphone, camera, or shared display between browsers. | Peer-to-peer WebRTC with optional TURN relay. |
| **Data** | Remember meetings and accounts across browser sessions and backend restarts. | SQLite plus a filesystem directory for recording binaries. |

The browser requires a secure context or localhost for permission-dependent features. An HTTPS deployment uses an HTTPS API and a `wss://` room socket. Signaling shares control data. The API receives explicitly uploaded recordings, while packet transport for a live call goes through WebRTC peers or TURN.

<details>
<summary><strong>Read the code in dependency order</strong></summary>

| Step | Read | What to look for |
| --- | --- | --- |
| 1 | [App shell](frontend/src/components/DashboardShell.tsx), [Home route](frontend/src/app/page.tsx), [Meeting list](frontend/src/components/MeetingList.tsx) | Which actions are global, which are dashboard-only, and how loading and retry are rendered. |
| 2 | [Meeting actions](frontend/src/components/MeetingActions.tsx), [Join modal](frontend/src/components/JoinMeetingModal.tsx), [Scheduler](frontend/src/components/ScheduleMeetingModal.tsx), [Calendar](frontend/src/app/calendar/page.tsx) | How the UI turns user input into a route or API request. |
| 3 | [Frontend API client](frontend/src/lib/api.ts), [TypeScript contracts](frontend/src/types/meeting.ts) | Base URL, bearer attachment, data contracts, and host vs. invite routes. |
| 4 | [FastAPI bootstrap](backend/app/main.py), [Meeting routes](backend/app/routers/meetings.py), [Pydantic schemas](backend/app/schemas.py), [CRUD](backend/app/crud.py) | Validation, authority checks, and database transitions. |
| 5 | [Models](backend/app/models.py), [Database setup](backend/app/database.py), [Seed data](backend/app/seed.py) | Key ownership and participant relationships, SQLite foreign keys, and startup behavior. |
| 6 | [Auth routes](backend/app/routers/auth.py), [Sign-in page](frontend/src/app/signin/page.tsx) | Password handling, session issuance, sign-out, and the optional demo path. |
| 7 | [Meeting room](frontend/src/app/meeting/%5Bcode%5D/page.tsx), [Room protocol](backend/app/routers/ws.py), [WebRTC hook](frontend/src/lib/useWebRTC.ts) | Enrollment, waiting-room transitions, signal exchange, and peer teardown. |
| 8 | [Media acquisition](frontend/src/lib/useMeetingMedia.ts), [Media controls](frontend/src/components/MeetingMediaControl.tsx), [Meeting settings](frontend/src/components/MeetingSettings.tsx), [Overflow controls](frontend/src/components/MeetingOverflowMenu.tsx) | Independent device lifecycles, permission recovery, and layout based on actual toolbar width. |
| 9 | [Share and annotation stage](frontend/src/components/ScreenShareStage.tsx), [Captions hook](frontend/src/lib/useMeetingCaptions.ts), [Takeaways](frontend/src/lib/meetingNlp.ts) | How collaboration data moves and what stays local. |

</details>

<a id="sqlite-schema-and-persistence"></a>
### 🗄️ SQLite schema and persistence
The schema separates an **account** from a **participant**. An account can host many meetings and join other rooms. A participant belongs to one meeting and may represent a guest without an account. Recordings point to their meeting; the files themselves are stored separately. An account’s Personal Room uses a mapping table so a reusable room ID can survive ending and reopening its live session.

```mermaid
erDiagram
    USERS ||--o{ MEETINGS : hosts
    USERS o|--o{ PARTICIPANTS : identifies
    USERS ||--o| ACCOUNT_CREDENTIALS : has
    USERS ||--o{ ACCOUNT_SESSIONS : authenticates
    USERS ||--o| ACCOUNT_PERSONAL_ROOMS : owns
    MEETINGS ||--o{ PARTICIPANTS : contains
    MEETINGS ||--o{ RECORDINGS : stores
    MEETINGS ||--o| ACCOUNT_PERSONAL_ROOMS : maps

    USERS {
        integer id PK
        string name
        string email UK
        string avatar_url "nullable"
        datetime created_at
    }
    ACCOUNT_CREDENTIALS {
        integer user_id PK,FK
        string salt
        string password_hash
    }
    ACCOUNT_SESSIONS {
        string token_hash PK
        integer user_id FK
        integer expires_at "Unix seconds"
    }
    MEETINGS {
        integer id PK
        string meeting_code UK
        string title
        text description "nullable"
        string meeting_type "instant or scheduled"
        integer host_id FK
        datetime scheduled_at "nullable"
        integer duration_minutes
        string status "scheduled, live, or ended"
        datetime created_at
        datetime started_at "nullable"
        datetime ended_at "nullable"
    }
    ACCOUNT_PERSONAL_ROOMS {
        integer user_id PK,FK
        integer meeting_id FK,UK
    }
    PARTICIPANTS {
        integer id PK
        integer meeting_id FK
        integer user_id FK "nullable for guests"
        string display_name
        string role "host or guest"
        string status "waiting or admitted"
        boolean is_muted
        datetime joined_at
        datetime left_at "nullable"
    }
    RECORDINGS {
        integer id PK
        integer meeting_id FK
        string filename
        string file_url
        integer size_bytes
        datetime created_at
    }
```

| Storage boundary | Data | Lifetime |
| --- | --- | --- |
| SQLite | Users, credentials, session token hashes, meetings, participants, personal-room mappings, recording metadata | Across restarts when the database file is on a persistent disk. |
| Recording directory | Uploaded WebM files | Across restarts when the directory is on a persistent disk. Back up it and the database together. |
| Backend process memory | Connected sockets and recent in-meeting chat | Same ASGI process and room lifetime. The last socket leaving clears that room’s cached chat. |
| Browser `sessionStorage` | Account bearer token and guest participant ID | Scope is the browser session/tab. The server expires or revokes account tokens independently. |
| Browser `localStorage` | Workspace chat, contacts, meeting notes, and meeting device/appearance preferences | Remains on that browser profile and origin across page reloads. |
| Browser component/peer state | Live media and controls, caption display, available transcript segments, annotations, and takeaways before export | Current room client. Export important notes or frames before leaving. |

SQLAlchemy turns on `PRAGMA foreign_keys=ON` when opening SQLite connections, and FastAPI closes the request-scoped session after use. Meeting codes have a uniqueness constraint and are stored as strings. Meeting lookups use the code; list queries filter by host and state. Creation and attendance actions use the internal IDs for relationships. Participant or recording rows depend on their meeting, while guest rows can have a null `user_id`.

Startup calls `Base.metadata.create_all`, which creates missing tables. It is not a versioned migration tool for editing existing columns. Seed data is inserted when there are no users. UTC timestamps are used in the backend. The scheduler serializes the browser-local selection as ISO time, and calendar and card components format times for the viewer, including handling SQLite timestamps returned without an offset.

<a id="meeting-lifecycle-and-join-sequence"></a>
### 🔄 Meeting lifecycle and join sequence

```mermaid
stateDiagram-v2
    [*] --> Scheduled: Save a schedule
    [*] --> Live: Create an instant meeting
    Scheduled --> Live: Owner starts
    Live --> Ended: Host ends for all
    Ended --> Live: Owner reopens Personal Room
    Ended --> [*]: Ordinary ended meeting stays in history
```

```mermaid
stateDiagram-v2
    [*] --> Waiting: Guest joins by code or invite
    [*] --> Admitted: Host enters through owner flow
    Waiting --> Admitted: Host admits
    Waiting --> Removed: Host removes or guest disconnects
    Admitted --> Removed: Host removes or guest disconnects
    Admitted --> Closed: Meeting ends and attendance closes
    Waiting --> Closed: Meeting ends and attendance closes
```

**Creation.** Instant creation assigns the code, creates a live meeting, and inserts its host row. Scheduling stores the date, duration, and optional description on a scheduled meeting. Both return a shareable invite computed by the response schema. Start uses the meeting owner to reuse the active host row and start the room if needed. On a Personal Room reopen, the owner retains the code and a new active host row can coexist with closed attendance from the last session.

**Joining.** A guest path creates a guest participant record regardless of the supplied name. A signed-in guest uses the account name. The owner path checks the account or the default demo owner. After the guest record exists, the browser registers its participant ID with the room socket. Guests remain in the waiting UI and defer media acquisition and peer readiness until the server says they are admitted. WebSocket notifications trigger participant refreshes, and a 15-second polling interval covers missed updates.

```mermaid
sequenceDiagram
    autonumber
    participant H as Host browser
    participant A as FastAPI REST
    participant D as SQLite
    participant W as Room WebSocket
    participant G as Guest browser

    H->>A: POST /api/meetings/instant
    A->>D: Insert live meeting and host participant
    A-->>H: Meeting code and invite
    H->>W: Register host participant
    G->>A: GET meeting by code
    A-->>G: Meeting details or error
    G->>A: POST join with identity
    A->>D: Insert waiting guest
    A-->>G: Guest participant ID
    G->>W: Register participant and announce join
    W-->>H: participant-joined
    H->>A: PATCH admit as owner
    A->>D: Change guest to admitted
    H->>W: participant-admitted
    W-->>G: Refresh participant record
    G->>G: Enable permitted media and peer signaling
    G->>W: Peer discovery and WebRTC signaling
    W-->>H: Relay WebRTC negotiation messages
    H-->>G: Media flows between the admitted peers
    H->>A: POST end as owner
    A->>D: End meeting and close attendance
    H->>W: meeting-ended
    W-->>G: Return to dashboard
```

Meeting inputs are validated in FastAPI/Pydantic and in the form for immediate feedback. API errors are exposed in the UI. Instant creation disables duplicate clicks while it waits and times out after ten seconds if the server is slow. A timeout can occur after a request was sent, so it is not proof that the server never created a room.

<a id="http-api-contracts"></a>
### 🔌 HTTP API contracts

Swagger at [`/docs`](http://localhost:8000/docs) shows exact request and response bodies. The backend API uses `/api/meetings` for meeting operations and `/api/auth` for optional accounts.

<details>
<summary><strong>Meeting endpoints · Create, search, admit, and end</strong></summary>

The paths below are relative to `/api/meetings`.

| Method | Path | Success | What it does |
| --- | --- | --- | --- |
| POST | `/instant` | 201 | Create a live meeting with a generated ID and an active host. |
| POST | `/schedule` | 201 | Persist a scheduled meeting and compute its invite. |
| GET | `/upcoming` | 200 | List this workspace’s scheduled meetings with future start times, ordered soonest first. |
| GET | `/recent` | 200 | List this workspace’s ended meetings, ordered newest first. |
| POST | `/personal` | 200 | Resolve the account’s reusable room or the demo room. |
| GET | `/{code}` | 200 | Read meeting details by code, with 404 for an unknown code. |
| POST | `/{code}/join` | 201 | Insert a waiting guest; an ended meeting rejects join with 400. |
| POST | `/{code}/start` | 200 | Start or enter as owner; reopen an ended Personal Room. |
| GET | `/{code}/participants` | 200 | Read attendance rows by meeting code. |
| PATCH | `/{code}/mute-all` | 200 | Set non-host participants’ mute flag as owner. |
| PATCH | `/{code}/participants/{id}/admit` | 200 | Admit a waiting guest as owner. |
| PATCH | `/{code}/participants/{id}/rename` | 200 | Update the display name; renaming a host requires the meeting owner. |
| DELETE | `/{code}/participants/{id}` | 204 | Remove a participant as owner. |
| POST | `/{code}/end` | 200 | End the meeting and close active attendance as owner. |
| POST | `/{code}/recordings` | 201 | Upload a multipart WebM and persist its metadata. |
| GET | `/{code}/recordings` | 200 | List saved recording metadata, newest first. |

For a schedule, the API accepts `title`, optional `description`, `scheduled_at` as an ISO timestamp, and `duration_minutes`. The API validates duration in the 5–480 minute range; the scheduler requires a minimum of 15 minutes. ID and invite are returned by the server. The meeting details route returns host display information without their login email.

</details>

<details>
<summary><strong>Account endpoints · Signup, session creation, and revocation</strong></summary>

The paths below are relative to `/api/auth`.

| Method | Path | Success | What it does |
| --- | --- | --- | --- |
| POST | `/signup` | 201 | Create a user, salted password hash, and active session. |
| POST | `/signin` | 200 | Verify credentials and issue a new session. |
| GET | `/me` | 200 | Return the profile for the current bearer; missing or invalid session returns 401. |
| POST | `/signout` | 204 | Revoke the supplied bearer session. |

</details>

<a id="websocket-room-protocol"></a>
### 📡 WebSocket room protocol

The room socket accepts JSON messages at `/ws/meetings/{code}`. A socket registers `participantId` and, for a signed-in host, the account token in a registration frame. The backend checks the participant’s meeting, the active attendance record, and account ownership for host registration. The server consumes registration frames and keeps the token out of room broadcasts. Clients use API refreshes as the source of truth for participant data after lifecycle events.

| Message family | What moves over the socket | Why it exists |
| --- | --- | --- |
| `register-participant` | Participant ID and optional account token | Bind the socket to attendance for room actions and disconnect handling. |
| `participant-joined`, `participant-admitted`, `participant-removed`, `participant-renamed` | Room event and, when relevant, participant ID or display name | Update client room state after HTTP mutations and notify clients of admission/removal. |
| `host-settings`, `mute-all`, `ask-all-unmute`, `meeting-ended` | Control values and lifecycle notifications | Synchronize meeting UI across participants. Selected privileged messages require a registered, authorized host. |
| `webrtc-hello`, `webrtc-hello-reply`, `webrtc-offer`, `webrtc-answer`, `webrtc-ice` | Peer IDs, SDP, ICE candidates, and media flags | Connect browser pairs and negotiate media. A target ID identifies the intended recipient for directed frames. |
| `webrtc-media-state`, `webrtc-bye` | Video, microphone, share flags, or peer departure | Update tiles and release the peer when it leaves. |
| `chat`, `reaction` | Message text or emoji plus sender metadata | Show short-lived conversation and reaction events across the room. |
| `annotate-op`, `annotate-permission`, `whiteboard-state` | Drawing operations, annotation permission, or board visibility | Align viewers on the same shared stage and coordinate edits. |
| `caption`, `recording-state` | Caption text and finality metadata, or recording indicator | Synchronize subtitles and recording state without pushing the raw audio to the signaling channel. |

The server broadcasts by room. The WebRTC client filters directed messages using `to` and ignores its own peer ID. Room chat replays up to the last 50 messages to new sockets. On a registered guest’s disconnect the server removes their participant row and announces the change. Host rows stay available until the meeting lifecycle closes them. The in-memory room manager is why the backend container runs **one Uvicorn worker**.

<a id="media-capture-and-collaboration"></a>
### 🎙️ Media capture and collaboration

**Capture and output.** [`useMeetingMedia`](frontend/src/lib/useMeetingMedia.ts) requests camera and microphone separately. Failure of one device does not force the other device off. Selected input IDs are passed into media constraints. Track cleanup runs when capture is disabled or the component is released. [`useMeetingDevices`](frontend/src/lib/useMeetingDevices.ts) refreshes available devices after the browser exposes them and when devices change. The UI also handles a denied, disconnected, or missing device. Speaker selection uses browser sink routing when available. Remote audio is played separately from muted video elements so switching gallery/speaker layout does not make voices depend on the displayed tile.
**Negotiation.** [`useWebRTC`](frontend/src/lib/useWebRTC.ts) keeps a peer connection per remote browser. A deterministic peer-ID comparison chooses the offerer. The offer establishes send/receive audio and video transceivers, and the answerer first applies the remote description and attaches local tracks before it answers. Early ICE candidates are buffered until a remote description is set, up to 64 per peer. Later camera and microphone changes use `replaceTrack()`. This keeps the room’s same peer connection when possible. A retry recreates media connections if the browser is waiting for participant audio.

**Participant share.** The room obtains the stream with `getDisplayMedia()` and conditionally requests that the browser keep focus in the meeting. It replaces the outgoing video track with the share, signals sharing state, and renders [`ScreenShareStage`](frontend/src/components/ScreenShareStage.tsx). Annotation coordinates are normalized to the visible capture area so the same stroke can be painted at different viewer sizes. Stopping capture detaches the share and restores the camera track when available.

```mermaid
flowchart LR
    S["Choose a source in browser picker"] --> T["Capture display track"]
    T --> U["Replace outgoing video track"]
    U --> V["Remote viewer displays share stage"]
    T --> P["Local preview stays in meeting"]
    P --> A["Draw onto annotation canvas"]
    A --> N["Normalize coordinates"]
    N --> R["Relay annotation operation"]
    R --> V
    T --> X["Stop capture"]
    X --> Y["Restore camera track when available"]
```

**Recording.** The recording client creates a `MediaStream` from the local screen share or camera and microphone. `MediaRecorder` produces chunks; on stop, the client assembles a WebM blob and uploads it with `FormData`. The API writes the file under `RECORDINGS_DIR` and stores the filename, URL, size, and timestamps. Static serving exposes the file under `/recordings/`. The browser needs to finish the upload successfully for a recording to appear in server storage.

**Captions and takeaways.** [`useMeetingCaptions`](frontend/src/lib/useMeetingCaptions.ts) starts the browser recognition engine only when captions are enabled and the local meeting microphone has a live track. It uses the selected language, clears timers on cleanup, separates recognition status from transcript text, can finalize a detected speech segment after a pause, and offers a bounded restart or supported language-pack setup. For the system-default device only, a fallback can reopen the recognition engine’s native microphone path. [`meetingNlp.ts`](frontend/src/lib/meetingNlp.ts) normalizes English/Hindi/Hinglish text, splits clauses, uses keyword matching and edit distance to classify intent, and ranks/deduplicates excerpts for export.

```mermaid
flowchart LR
    M["Selected live microphone"] --> S["Browser speech recognition"]
    S --> I["Interim captions"]
    S --> F["Final speaker-attributed text"]
    I --> W["Room text events"]
    F --> W
    F --> N["Normalize and split clauses"]
    N --> C["Classify decisions, actions, and questions"]
    C --> O["Review and export takeaways"]
```

<a id="identity-access-and-scope"></a>
### 🛡️ Identity, access, and scope

Signup normalizes the email and stores a random salt and a `scrypt` password hash under a user ID. Sign-in compares the hash and issues a random bearer token. SQLite stores a SHA-256 digest of that token, its user ID, and a 12-hour expiry. The temporary browser token stays in `sessionStorage`. Server-owned meeting actions check the bearer account against `Meeting.host_id`. Selected live host messages also verify the registered participant and owner. Signup, sign-in, and profile responses avoid storing credentials in cache.

The default workspace deliberately allows evaluators to act as the seeded owner without login. Meeting lookup, guest joining, and code-based invitation are part of the demo design. Keep permissions claims scoped to what the code enforces.

| Boundary | What is implemented | Where the demo scope ends |
| --- | --- | --- |
| **Authentication** | Optional password-based signup, sign-in, expired-session rejection, and sign-out revocation. | No account verification, password reset, or organization identity provider. Demo host authority intentionally uses the default account. |
| **Meeting authority** | Backend owner checks for start, end, admit, remove, mute-all, and host rename. | Schedule metadata such as passcodes, repeat rules, encryption presets, and persisted room-lock policy are outside enforcement. |
| **Room messaging** | Room-based WebSocket fan-out and checks on selected host events. | The relay is not a comprehensive authorization service for all peer messages, guest identity, or room history. |
| **Recording access** | Files and metadata are stored per meeting; files are exposed by the static recordings route. | Treat recordings on a public demo as sample material. There is no per-file authenticated download gate in that static route. |
| **Local browser features** | Chat threads, contacts, notes, and settings can persist in one browser. | These stores do not provide account-based sync across devices. |
| **Speech and media** | Device handling, remote audio, and browser recognition with recovery UI. | Browser support, autoplay, input signal, network access, and installed language packs affect real-device results. Browser recognition may rely on a browser-provided online service. |

SQLite and a single signaling process keep the assignment’s deployment small. SQLite has a single-writer constraint. Mesh media sends a stream to each connected peer, so per-user upstream work grows with the number of peers. More workers would require shared room coordination. Larger calls would benefit from a media server. These choices describe the evaluation build’s operating envelope.

<a id="configuration-and-deployment"></a>
### ☁️ Configuration and deployment

For the assignment, **SQLite stays the database**. On a deployed backend, put the database file and recordings directory on a persistent volume. That provides durable storage without a managed cloud SQL service.

| Variable | Where | Default or use |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Frontend build/dev process | `http://localhost:8000` locally. Use the public HTTPS backend URL for deployment. The frontend derives `ws://` or `wss://` from it. |
| `NEXT_PUBLIC_ICE_SERVERS` | Frontend build | Optional JSON array of WebRTC ICE servers. A valid nonempty array replaces the defaults. |
| `NEXT_PUBLIC_TURN_URL`, `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL` | Frontend build | Optional TURN configuration added alongside default STUN when there is no ICE override. These values are visible to browser clients. |
| `FRONTEND_URL` | Backend | `http://localhost:3000` locally. Used for invite links returned by the API. |
| `ALLOWED_ORIGINS` | Backend | Comma-separated allowed browser origins for REST CORS. The configured frontend origin is included. |
| `DATABASE_URL` | Backend | `sqlite:///./zoom_clone.db` locally. An example on a mounted volume is `sqlite:////data/zoom_clone.db`. |
| `RECORDINGS_DIR` | Backend | `recordings` locally. An example on a mounted volume is `/data/recordings`. |
| `PORT` | Backend container | `8000` by default. Uvicorn binds the container to all interfaces. |
| `NEXT_OUTPUT` | Frontend container build | `standalone` in the Dockerfile to produce its Node server artifact. |

**Split cloud deployment.** Deploy [`frontend/`](frontend/) as a Next.js app and [`backend/Dockerfile`](backend/Dockerfile) as an ASGI web service that supports WebSocket upgrades. Mount the backend volume, set the exact public frontend origin, and set the frontend’s public API URL before building. The backend container runs a single worker to share its in-memory room registry. Check the resulting site and API from a different network before submitting.

**Compose deployment.** [`docker-compose.yml`](docker-compose.yml) runs both containers and persists data in `zoom_data`. For internet access, terminate HTTPS and forward WebSocket upgrades through your ingress or reverse proxy. If front and back are on different origins, keep `FRONTEND_URL`, `ALLOWED_ORIGINS`, and `NEXT_PUBLIC_API_URL` consistent with those public origins. TURN configuration is important on networks where browsers cannot establish a direct media connection.

<details>
<summary><strong>Deployment verification checklist</strong></summary>

- [ ] Frontend loads on its public URL and lists meetings from the intended backend.
- [ ] Backend health responds over HTTPS and replies to the frontend’s allowed origin.
- [ ] A generated invite opens the public frontend in an independent browser/device.
- [ ] Waiting-room admission and End for All reach the other device over the secure room socket.
- [ ] Two users on different networks can hear and see each other, including through TURN if direct media is blocked.
- [ ] A scheduled meeting remains in Upcoming after restarting the backend.
- [ ] The repository and the deployed application links are ready for submission.

</details>

<a id="verification-and-assignment-coverage"></a>
### ✅ Verification and assignment coverage

#### 🏆 Evaluator Rubric Summary

| Criterion | Status | Evidence in Repository &amp; Live Deployment |
| --- | :---: | --- |
| **⚡ Functionality** | ✅ Complete | Instant/scheduled rooms, join by ID/link, Waiting Room admit/remove, WebRTC audio/video, screen share + remote annotation, live captions &amp; AI summary export, recording archive. |
| **🎨 UI / UX Parity** | ✅ Complete | Zoom Workplace shell (`64px` top bar, `80px` rail), matching squircle Home actions, compact + 2-column scheduler, Speaker/Gallery layouts, mobile responsive sheet &amp; overflow menu. |
| **🗄️ Database Design** | ✅ Complete | 7 normalized relational tables (`users`, `account_credentials`, `account_sessions`, `account_personal_rooms`, `meetings`, `participants`, `recordings`) with FK constraints &amp; cascade deletes. |
| **🧱 Code Quality** | ✅ Verified | `eslint` (`0` errors), `tsc --noEmit` (`0` errors), Turbopack `next build` (`10/10` routes), `compileall` clean, explicit error recovery banners &amp; cleanup hooks. |
| **🧩 Code Modularity** | ✅ Complete | Clean separation across Next.js routes, reusable UI components, focused hooks (`useWebRTC`, `useMeetingMedia`, `useMeetingCaptions`, `meetingNlp`), FastAPI routers, `crud.py`, and `config.py`. |
| **🚀 Live Deployment** | ✅ Verified | Live frontend on [Vercel](https://zoom-two-mu.vercel.app/), ASGI WebSocket backend on Railway with `/data` persistent SQLite/recordings, Metered TURN ready, plus `docker-compose.yml`. |

The verification rows below give a concrete way to evaluate each flow against the assignment. Where a feature depends on external browser services or hosting, test it on the same browser and deployment that the evaluator will use.

| Requirement | Where to start | What to verify |
| --- | --- | --- |
| Dashboard | [Home](http://localhost:3000/) | The three actions are easy to find. Upcoming and Recent show API data and communicate loading, empty, or failed requests. |
| Instant meeting | New meeting | A fresh ID and invite are generated; the owner enters the room as host. |
| Guest join | Join dialog or invite link in a separate browser | An invalid code produces a clear error. An anonymous guest supplies a name and arrives in the waiting room. A duplicate name does not grant host privileges. |
| Schedule | Schedule dialog or weekly calendar | Save a future date and duration, open its invite, and confirm it remains in Upcoming on refresh. The free-text description remains API-only in the current UI. |
| Data model | [Models](backend/app/models.py) and [schema diagram](#sqlite-schema-and-persistence) | A meeting has an owner, many possible participants, and separate attendance and recording records. |
| Responsive bonus | Narrow desktop or mobile viewport | Open Participants, confirm primary controls stay visible, and find collapsed controls under More. |
| Account bonus | [Sign-in screen](http://localhost:3000/signin) | Sign up, sign out, sign in, and verify the account’s meeting ownership and Personal Room. |
| Host-controls bonus | Participants and Host tools | Admit, remove, mute all, rename yourself, and end the meeting for everyone. |
| Submission | [Repository](https://github.com/Keshav-Bhatnagar/ZOOM) and [deployed frontend](https://zoom-two-mu.vercel.app/) | Confirm access to both URLs and repeat the private-window invite check against the deployed backend. |

<details>
<summary><strong>Build and local checks</strong></summary>

From `frontend/`:

```sh
npm run lint
npx tsc --noEmit
npm run build
```

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m compileall -q app
```

For an isolated API smoke test, point the backend at a separate SQLite path and use [Swagger](http://localhost:8000/docs) to create, fetch, join, admit, end, and list the room. An isolated browser test can use simulated camera/microphone inputs to verify signaling, tracks, and playback. Physical devices and cross-network connectivity require a real two-device call. A simulated caption result verifies UI and fallback behavior without proving that the user’s browser recognizes live speech.

</details>

<details>
<summary><strong>Troubleshoot by symptom</strong></summary>

| Symptom | Check first |
| --- | --- |
| Home loads and the agenda reports an error | Confirm `/api/health`, the frontend API origin, and the allowed browser origin. |
| Invite opens localhost on another machine | Deploy the frontend and set the backend `FRONTEND_URL` to its public origin. Use the live room’s invite-copy action. |
| A guest can’t enter | Check the code, meeting status, and waiting-room admission. For host actions, use the account or demo workspace that owns the meeting. |
| Camera permission succeeds but the tile is blank | Open Video options, select the correct device, and check the capture warning or playback status. |
| Others can’t hear you | Check Audio settings and test the selected input. If the meter is flat there and in the OS, check device mute and input volume. |
| You can’t hear others | Check the speaker selection and **Enable Audio** prompt. If connected media stalls across networks, verify that TURN is configured and reachable. |
| Captions hear speech but produce no words | Check the selected caption language, microphone input, and browser speech service. Retry or use the on-device setup when offered. |
| A recording is missing | Stop recording before leaving and wait for the upload result. Confirm the backend recording path is writable. |
| Meetings disappear after a redeploy | Verify that the same SQLite file is mounted on persistent storage and that both builds point to the intended backend. |
| Room events differ between users | Check the secure WebSocket path and use one backend worker for the in-memory room manager. |

</details>

</keshavBhatnagar>
