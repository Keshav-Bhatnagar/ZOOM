# ZOOM · Video Conferencing Workspace

Independent Scaler SDE Fullstack Assignment demo, with a seeded workspace and optional accounts. Start a call in one browser, send the invite to another, and admit the guest. Use sample names and meeting content.

[Open the deployed frontend](https://zoom-two-mu.vercel.app/) · [View the GitHub repository](https://github.com/Keshav-Bhatnagar/ZOOM) · [Run locally with SQLite](#run-it-from-a-clean-checkout)

**Try it in two browsers.** Start **New meeting** and copy the invite from meeting information. Open it in a signed-out window, enter a sample name, then use **Participants → Admit** from the host window. After checking audio, choose **End → End Meeting for All** and look for the room in **Recent**.

| Start with a question | Open this walkthrough | What to look for |
| --- | --- | --- |
| **What happens between Send Invite and the first hello?** | [Run the two-browser demo](#the-90-second-demo) → [Trace the same invite through the stack](#meeting-lifecycle-and-join-sequence) | Watch the waiting guest enter, then follow the database update, socket notification, and WebRTC handshake. |
| **Can two people named Alex have different permissions?** | [Try the duplicate-name demo](#demo-same-name) → [Inspect the ownership checks](#identity-access-and-scope) | The host can click Admit. The other Alex is still a guest. |
| **What survives after everyone closes the tab?** | [Try captions and export](#captions-transcript-and-takeaways) → [Compare SQLite, room memory, and browser storage](#sqlite-schema-and-persistence) | Follow a scheduled meeting, a room chat message, a WebM file, and a transcript through their different lifetimes. |
| **What should I check before submitting?** | [Start from a clean checkout](#run-it-from-a-clean-checkout) → [Walk the assignment checklist](#verification-and-assignment-coverage) | Reproduce core workflows and identify the checks that need a deployed backend or real devices. |

**Product**

[Run a two-browser call](#the-90-second-demo) | [Find your next meeting](#home-and-navigation) | [Choose a workspace](#accounts-and-participant-identity) | [Enter by code or invite](#start-join-and-reuse-a-room) | [Book time on the calendar](#scheduling-and-calendar) | [Run the room](#inside-a-live-meeting) | [Share, draw, and record](#screen-sharing-whiteboard-and-recording) | [Turn speech into takeaways](#captions-transcript-and-takeaways) | [Use chat, contacts, and notes](#chat-contacts-and-local-notes) | [Browse the screenshots](#product-gallery)

**Engineering**

[Run both services](#run-it-from-a-clean-checkout) | [Open the architecture map](#architecture-and-source-map) | [Read the schema](#sqlite-schema-and-persistence) | [Follow an invite](#meeting-lifecycle-and-join-sequence) | [Inspect the HTTP API](#http-api-contracts) | [Follow the socket events](#websocket-room-protocol) | [Connect the media](#media-capture-and-collaboration) | [Follow drawings and captions](#canvas-and-nlp-architecture) | [Check identity and authority](#identity-access-and-scope) | [Configure and deploy](#configuration-and-deployment) | [Verify the assignment](#verification-and-assignment-coverage) | [Debug a symptom](#troubleshoot-by-symptom)

## Product

The workspace links three jobs that happen at different times. Before a meeting, the host can schedule it or start one immediately. During the call, the host manages admission while participants share media and collaborate. After the call, the host can find its entry in Recent and export any notes or transcript takeaways they captured.

| User | What they need | How the app supports it |
| --- | --- | --- |
| **Host** | Start a call quickly, share a route into it, and control admission. | New Meeting, Personal Room, generated invite links, Participants, and Host tools. |
| **Guest** | Enter the right meeting with a recognizable name. | Join by ID or link, confirm a display name when signed out, and wait for admission. |
| **Organizer** | Put a meeting on a calendar and find it later. | Scheduling with a start, end, and duration, an Upcoming list, and a weekly calendar. |
| **Evaluator** | Try the core flows without creating accounts or setting up data first. | A default workspace, seeded meetings, and a reproducible two-browser demo. |

A presenter can also draw over a shared tab or whiteboard. When captions are available, the participant can use the resulting text to review decisions, actions, and questions after the meeting.

```mermaid
flowchart LR
    Home["Home"] --> Start["Start instant or Personal Room"]
    Home --> Schedule["Schedule from Home or Calendar"]
    Schedule --> Owner["Owner starts room"]
    Start --> Owner
    Home --> Join["Join by code or invite"]
    Join --> Waiting["Guest waits for host"]
    Waiting -->|"Host admits guest"| Live["Live room"]
    Owner --> Live
    Live --> Work["Chat, share, annotate, or turn on captions"]
    Work --> Exports["Export notes or takeaways, or finish a recording"]
    Live --> Recent["End for everyone then check Recent"]
```

### The 90-second demo

1. **Open Home** in a desktop browser. Use the [deployed frontend](https://zoom-two-mu.vercel.app/) or [start both services locally](#run-it-from-a-clean-checkout). A fresh local database includes the demo workspace. To test an account, use the profile menu to sign up first.
2. **Click New meeting.** The browser enters the room as host. Open the meeting information at the top and copy its guest invite link.
3. **Open the invite in a private window or a second browser.** Enter a name such as *Demo Guest* and join. The second window shows that the host needs to admit you.
4. **Return to the host and open Participants → Admit.** If the toolbar is narrow, find Participants under **More**. With permission granted, test audio in both directions. Use headphones during a same-device demo to avoid feedback.
5. **Open Chat**, send a short message, and use **React**. Then choose **End → End Meeting for All** and check **Recent** on the host’s dashboard.

<details>
<summary><strong>Second demo · Schedule a meeting and see it persist</strong></summary>

1. On Home, click **Schedule**, enter a topic and description, and choose a future start and end. Leave at least 15 minutes between them.
2. Save. Check the confirmation for the meeting ID, duration, and invite.
3. Return to Home and find the topic under **Upcoming**. Open **Calendar** and navigate to the scheduled time.
4. Reload the page. The same topic and ID should remain because the schedule was saved in SQLite.
5. Start the scheduled meeting from its owner’s workspace. A guest using the invite follows the normal waiting-room flow.

</details>

<a id="demo-same-name"></a>
<details>
<summary><strong>Third demo · Verify identity by using the same display name twice</strong></summary>

1. Start a meeting in the demo workspace as Alex Johnson, or sign up and create a meeting under a new account.
2. In a signed-out window, enter the exact same name when joining by code or invite.
3. Check the host’s Participants panel. The first participant is the host. The second is a separate guest in the waiting room, even though the names match.
4. For a signed-in guest, repeat the invitation after signing in with a different account. The room uses that account’s display name automatically.

</details>

### Home and navigation

Home prioritizes **New meeting**, **Join**, and **Schedule** so a user can pick an action without opening the calendar. The local clock supplies date and time context. The agenda provides **Upcoming** and **Recent** views, meeting counts, meeting IDs, and a route into the calendar. It communicates loading, empty, and failed fetch states and offers retry on failure.

The workspace shell includes Home, Chat, Calendar, Contacts, More, and Settings or meeting preferences, depending on screen size. The top bar offers meeting search using **Ctrl+K** or **Cmd+K**, global Join and Schedule entry points, and the account menu. The orange camera action starts a room. The blue Join and Schedule actions open their respective forms. The dashboard shortcuts lead to Personal Room, Calendar, and notes. Profile, time, ID, duration, title, and participant count answer common questions without requiring the user to enter a room.

| Area | What it shows | What to try |
| --- | --- | --- |
| **Upcoming** | Future scheduled meetings for the current workspace | Schedule a meeting and watch for the new card. |
| **Recent** | Ended meetings from the current workspace | End a call for everyone, then look for its history entry. |
| **Search** | Matching meetings and quick navigation | Use a title or formatted meeting ID. Search works against the lists fetched for the workspace. |
| **Profile** | Account name and initials when signed in, or the seeded demo profile | Sign in, sign out, start Personal Room, or open meeting preferences. |
| **Calendar** | Meetings placed on a local weekly grid | Jump to a date, switch week views, or choose an hour to schedule. |

### Accounts and participant identity

The assignment’s core workflows work with a default user. The app therefore offers three paths with different responsibilities.

| Entry path | Name shown in the room | Role and access |
| --- | --- | --- |
| **Continue as demo user** | Alex Johnson on host flows | Uses the seeded workspace to create and host meetings. |
| **Sign in or create an account** | The account’s display name and initials | Hosts meetings owned by that account. Joins another owner’s room as a guest. |
| **Join without an account** | Name entered in the join dialog or pre-join form | Joins as a guest with their own participant record and permissions. |

The optional account flow lives at [`/signin`](http://localhost:3000/signin) when running locally. Enter an email and password to sign in, or add a display name to sign up. A new password requires at least 12 characters. The current tab retains the session. Signing out revokes it and returns you to the demo workspace. Signed-in users have their own scheduled and recent meeting lists and a reusable Personal Room.

A role is an attribute of the participant record, backed by meeting ownership for host actions. The account name answers “who is speaking?” The role answers “who can admit guests or end this meeting?” Two participants can show the same name while remaining separate participants.

### Start, join, and reuse a room

**New meeting.** Use the primary action to start an instant meeting and enter as its host. The server assigns a unique 10-digit ID. Copy the link or ID from meeting information and send it to guests. The New meeting options also provide a screen-share-first entry and a Personal Meeting ID shortcut.

**Join.** Paste a meeting ID or a link that contains the meeting code. Formatted IDs can include spaces or hyphens. Signed-out participants provide a name. Signed-in participants use their account name. Invalid codes or ended meetings return a message. For a waiting guest, the host can see the request and choose Admit or Remove. Audio and video capture for the guest starts after admission and follows their device preferences.

**Personal Room.** Reuse a stable meeting ID instead of generating a different one for each recurring conversation. The demo workspace has a seeded Personal Room at **923 846 2779**. A signed-in account receives its own on first use. Ending the session closes the current call. The owner can reopen Personal Room later with the same ID. Other ended meetings stay in Recent.

**Leave and end.** Leaving releases your local meeting media and keeps the meeting alive for others. **End Meeting for All** changes the meeting state, notifies the connected clients, and places the meeting in Recent.

### Scheduling and calendar

The scheduler is available as a dashboard dialog and a standalone `/schedule` route. In the compact view, enter a **topic** and choose a **start and end date/time**. The form calculates the **duration**, validates that the meeting starts in the future, and rejects an interval under 15 minutes. A successful save shows the generated ID and invite. The dashboard agenda and calendar refresh through the meeting update event.

The calendar uses a mini-month picker, previous and next week navigation, a Today shortcut, work-week and full-week views, and meeting status filters. Meeting blocks use the displayed start time and duration. Clicking an hourly slot opens the scheduler prefilled to that slot. Time inputs are interpreted in the browser’s local timezone for submission and converted to an ISO UTC timestamp. The expanded timezone selector is a display option.

<details>
<summary><strong>What the advanced scheduling fields currently do</strong></summary>

The form captures the core schedule and allows a free-text **Description**. The API stores the entered text with the meeting and returns it in meeting details. Invite links expose meeting details to guests, so use the description for shareable agenda notes.

Saving a meeting generates its own ID. Advanced choices such as recurrence, invitees, and encryption presets are form previews. The scheduler sends only the core schedule and the user’s description. Use the live room controls for in-meeting moderation and share the generated invite link directly.

</details>

### Inside a live meeting

The room places video and audio first, with details and moderation reachable from the toolbar or side panels. On narrow screens the workspace chrome recedes, the side panel fits the meeting as a bottom sheet, and overflow depends on available toolbar width—including when a panel is open on desktop.

| Control | What it does | Where to look |
| --- | --- | --- |
| **Audio** | Mute or unmute, choose an input and speaker, test sound or check microphone level in settings | Audio button and its options chevron |
| **Video** | Start or stop the camera, choose a camera, mirror or soften the local preview | Video button and its options chevron |
| **Participants** | See hosts and guests, open the waiting list, and find invite and moderation actions | Toolbar or **More → People** |
| **Chat** | Send text to connected participants in the current room | Toolbar or **More → People** |
| **React** | Show an emoji with a sender name. Preferences control animation and tone. | Toolbar or **More → People** |
| **Share** | Pick a tab, window, or display, or open a shared whiteboard | Toolbar |
| **Record meeting** | Capture the initiating browser’s available local tracks into a WebM file | Toolbar or **More → Meeting tools** in a recording-enabled local instance |
| **Host tools** | Rename yourself, surface meeting controls, and manage participant permissions | Toolbar or **More → Meeting tools** |
| **Preferences** | Show captions and open meeting settings | **More → Preferences** |
| **End / Leave** | Leave the room or end it for everyone as host | Toolbar |

Hosts can admit or remove a guest and mute all guests from the participant panel. Asking guests to unmute sends a prompt. In-room permissions for unmuting, starting video, chatting, and renaming are applied by the meeting clients. The Waiting Room and Lock Meeting switches live in room UI state. The backend has no persisted lock policy.

Gallery and speaker layouts offer different ways to organize the stage. The room can hide self-view. If the camera fails, the tile gives useful feedback and the options menu identifies the issue instead of showing an empty feed. When the browser blocks remote playback, **Enable Audio** asks it to play in response to a click.

<details>
<summary><strong>Walk through the device and layout controls</strong></summary>

| Situation | Where to start | What to expect |
| --- | --- | --- |
| Change your display name | Open **Participants** and choose **Rename** on your own row. | The new label appears on the stage and in the participant list. The role and meeting owner stay the same. |
| Focus on the conversation | Switch between **Gallery** and **Speaker** view from the room header. | Gallery shows several tiles. Speaker view emphasizes one participant. The active speaker indicator responds to detected audio. |
| Switch camera or microphone | Open the chevron next to **Audio** or **Video** and choose a device. | The meeting updates its selected source. If capture fails, the menu exposes an error and lets you choose again. |
| Check a preference before joining | Use **Meeting Preferences** from the profile or open **More → Settings** inside the room. | Settings include entry mute and video defaults, mirroring, noise suppression, and reaction animation or presentation. |
| Recover a missing control | Open **More** if the viewport is narrow or a side panel is open. | Actions move into grouped sections such as People, Meeting tools, and Preferences based on the toolbar’s available width. |

</details>

### Screen sharing, whiteboard, and recording

**Share a tab or window.** Open **Share → Choose a tab, window, or screen**. The browser provides the selection and permission dialog. The meeting displays the chosen source on its own stage and, on browsers that support capture-focus control, keeps the meeting tab focused. **Stop Share** or the browser’s capture stop button returns the stage to video. The available source and audio choices depend on the browser and operating system. The checkbox for source audio can include it in a local recording. Other participants receive the presenter’s microphone and shared video.

**Annotate.** Open **Annotate** on the shared stage. The toolbar includes pointer, pen, stamps, spotlight, eraser, color and stroke size, undo, redo, clear, and saving an annotated image. Where participant annotation is enabled, drawing operations can appear on other clients over the same source. Pointer movement, spotlight, and undo/redo operate locally. The shared operations include pen/eraser segments, stamps, and clear. A whiteboard uses the same annotation surface without a captured video source. The presenter can allow or revoke viewer annotation from the share controls. To see both sides, draw first as presenter, then enable **Allow Annotate** and try drawing from the guest window.

**Record.** Recording is disabled by default for the public demo. If enabled in a trusted local environment, start and stop recording from the toolbar or More menu. The browser uses the presenter’s local capture or camera and available microphone, broadcasts recording status, then uploads the finished WebM.

### Captions, transcript, and takeaways

Turn on **More → Show captions**. The app asks the browser to transcribe the meeting microphone, displays interim results as they arrive, and associates the words with the speaker. Captions from other participants arrive as text over the room connection when those participants’ own recognizers produce results. Muting pauses local transcription while other participants can still send captions.

The caption status distinguishes starting, listening, detected speech, unavailable service, and no input detected. After an utterance the app can ask the engine to finalize its pending words. If using the system-default device, it can retry using the browser’s default microphone path. Where the browser supports on-device recognition and a language pack is available to install, the UI offers setup after eligible failures. The built-in recognition engine determines actual language and device support.

**My Notes → Transcript / Takeaways** lets users work with final caption segments. The available language choices are US English, Indian English, and Hindi. The takeaways feature groups recognizable decisions, action items, questions, and useful details and can export a text brief. It ranks and groups excerpts with rules. Incomplete speech recognition and ambiguous phrasing can affect which excerpts appear. See [the captions and takeaways pipeline](#canvas-and-nlp-architecture) for the classification rules.

<details>
<summary><strong>Open an illustrative takeaways export</strong></summary>

```text
=== AI MEETING SUMMARY ===
Meeting: Sprint Sync
Meeting ID: 324 311 1184
Duration: 05:12
Participants (2): Alex (host), Demo Guest (guest)

Decisions Made:
- [Alex] We decided to move the demo to Thursday.

Action Items:
- [ ] (Demo Guest) I will send the invite by 5 pm.
```

This is an excerpt. The export can also include key topics, summary highlights, questions, numbers and commitments, recent room chat, personal notes, and notes when those inputs exist. Use the Transcript view to review timestamped speech. The meeting summary download omits the raw transcript when it has meeting metadata.

</details>

### Chat, contacts, and local notes

- **Workspace Chat (`/chat`)** has named threads, local messages or notes, starred views, and a **Meet Now** action that creates a server-backed meeting. These threads stay in the current browser. In-meeting Chat is a separate live room feature.
- **Contacts (`/contacts`)** supports adding a contact, looking it up by name or email, starring it, and starting a meeting from its detail view. The directory is browser-local.
- **My Notes** in the meeting can store text against a meeting code in the current browser and export it as a text file. Transcript takeaways can be used to start or supplement a note.
- **Device and appearance preferences** include entry defaults, mirroring, noise suppression, reaction presentation, and chat avatars. The controls for microphones, cameras, and speaker routing depend on browser permissions and hardware availability.

### Product gallery

Expand the captures that match the workflow you’re evaluating. The screenshots use sample data. Browser permissions and layout vary with the environment.

<details>
<summary><strong>Home · Meeting shortcuts and calendar agenda</strong></summary>

![Home with a local clock, meeting shortcuts, and the Upcoming list](docs/screenshots/home-dashboard.png)

</details>

<details>
<summary><strong>Join and Schedule · Meeting entry, compact form, advanced form</strong></summary>

![Join dialog with an input for a meeting ID or invite](docs/screenshots/join-modal.png)

![Compact scheduler with date and time fields](docs/screenshots/schedule-compact.png)

![Scheduler showing advanced controls alongside core fields](docs/screenshots/schedule-advanced.png)

</details>

<details>
<summary><strong>Live room · Gallery, Participants, annotation, and captions</strong></summary>

![Host meeting view in the gallery layout](docs/screenshots/meeting-host-gallery.png)

![Participant panel and meeting controls](docs/screenshots/meeting-participants-menu.png)

![Shared screen with annotation tools](docs/screenshots/meeting-screen-share-annotate.png)

![Live captions and the takeaways panel in a sample room](docs/screenshots/meeting-captions-takeaways.png)

</details>

<details>
<summary><strong>Image slots · Additional captures to add before submission</strong></summary>

| Capture to add | Suggested filename | Show |
| --- | --- | --- |
| Sign-in and signup | `docs/screenshots/signin.png` | Account form and Continue as demo user. |
| Guest waiting room | `docs/screenshots/guest-waiting-room.png` | The guest’s waiting state and, optionally, the host’s Admit action side by side. |
| Narrow meeting toolbar | `docs/screenshots/mobile-toolbar.png` | Primary controls plus More with its grouped actions. |
| Audio and video menus | `docs/screenshots/device-options.png` | The device selectors and a warning with recovery steps. |
| Weekly calendar | `docs/screenshots/weekly-calendar.png` | Upcoming meetings laid out as time blocks with the date picker visible. |
| Personal Room restart | `docs/screenshots/personal-room-restart.png` | The same code in meeting information after the owner reopens a previous call. |

Use a test account and sample meeting data for new captures.

</details>

## Engineering

The system has two servers and a browser media plane. Next.js renders and runs the workspace. FastAPI owns meeting lifecycle, account sessions, and the room signaling channel. SQLite stores relational state. Connected browsers exchange media using WebRTC. The FastAPI WebSocket carries signaling and room events.

### Run it from a clean checkout

**Prerequisites.** Use Node.js 22 LTS (22.13 or later) with npm, and Python 3.12. The Docker setup supplies Node.js 20 and Python 3.12. Use a desktop browser with microphone and camera permissions for the media demo. Local development uses ports **3000** for the frontend and **8000** for the API.

**Terminal 1 · API and SQLite**

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The default command uses `backend/zoom_clone.db` and `backend/recordings/` relative to that working directory. On a fresh database, the backend creates the schema and seeds four upcoming meetings, five ended meetings with participant history, and one Personal Room. Seed times are relative to first setup. Meetings stop appearing under Upcoming when their scheduled times pass. Start with a separate database file if you need fresh sample data while preserving your existing history.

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

The [Compose file](docker-compose.yml) exposes both localhost ports and mounts `zoom_data` at `/data` in the backend. The database defaults to `/data/zoom_clone.db` and recordings to `/data/recordings`. `docker compose down` stops the containers while retaining the named volume. Set the frontend build argument to the API URL reachable by the browser. Local Compose exposes this at `http://localhost:8000`.

</details>

### Architecture and source map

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

The repository pins Next.js 16.5.1 and React 19.3.1, with TypeScript 5 and Tailwind CSS 4.3.3. The Python service pins FastAPI 0.115.6, SQLAlchemy 2.0.36, and Pydantic 2.10.3. See [frontend/package.json](frontend/package.json) and [backend/requirements.txt](backend/requirements.txt).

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

#### Dashboard data and rendering

Home composes [ClockCard](frontend/src/components/ClockCard.tsx), [MeetingActions](frontend/src/components/MeetingActions.tsx), and [MeetingList](frontend/src/components/MeetingList.tsx). MeetingList presents data and request state, and [MeetingCard](frontend/src/components/MeetingCard.tsx) renders an individual meeting entry. The clock formats browser-local time after hydration. Keeping it independent of the agenda lets it update without refreshing meeting data.

The dashboard gets agenda data through the API client. A successful schedule dispatches `zoom:meetings-updated` so mounted views fetch the latest server state. Ending the call returns participants to the workspace, which fetches the agenda when it mounts. A failed request exposes a retry, while a successful request with zero results shows an empty state. [Navbar](frontend/src/components/Navbar.tsx) renders the global actions and search UI. The shell handles agenda search data and orchestration. [DashboardShell](frontend/src/components/DashboardShell.tsx) and [Sidebar](frontend/src/components/Sidebar.tsx) provide shared navigation across routes.

```mermaid
flowchart LR
    Shell["Workspace shell and navigation"] --> Home["Home"]
    Home --> Clock["ClockCard"]
    Home --> Actions["MeetingActions"]
    Home --> List["MeetingList"]
    List --> Card["MeetingCard"]
    Actions --> Mutate["Create or schedule through API"]
    Mutate --> Refresh["Meeting update event"]
    Refresh --> List
    Refresh --> Calendar["Calendar"]
    List --> Fetch["Fetch Upcoming and Recent"]
    Fetch --> Result{"Result"}
    Result -->|"Pending"| Load["Loading"]
    Result -->|"No meetings"| Empty["Empty"]
    Result -->|"Meetings"| Card
    Result -->|"Request failed"| Retry["Error and retry"]
    Retry --> Fetch
```

### SQLite schema and persistence

The schema separates an **account** from a **participant**. An account can host many meetings and join other rooms. A participant belongs to one meeting and may represent a guest without an account. Recordings point to their meeting and reference a file on disk. An account’s Personal Room uses a mapping table so a reusable room ID can survive ending and reopening its live session.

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
| Recording directory | Uploaded WebM files | Across restarts when the directory is on a persistent disk. Preserve the corresponding database and media files when backing up the backend. |
| Backend process memory | Connected sockets and recent in-meeting chat | Same ASGI process and room lifetime. The last socket leaving clears that room’s cached chat. |
| Browser `sessionStorage` | Account bearer token and guest participant ID | Scope is the browser session/tab. The server expires or revokes account tokens independently. |
| Browser `localStorage` | Workspace chat, contacts, meeting notes, and meeting device/appearance preferences | Remains on that browser profile and origin across page reloads. |
| Browser component/peer state | Live media and controls, caption display, available transcript segments, annotations, and takeaways before export | Current room client. Export important notes or frames before leaving. |

SQLAlchemy turns on `PRAGMA foreign_keys=ON` when opening SQLite connections, and FastAPI closes the request-scoped session after use. Meeting codes have a uniqueness constraint and are stored as strings. Meeting lookups use the code. List queries filter by host and state. Creation and attendance actions use the internal IDs for relationships. Participant or recording rows depend on their meeting, while guest rows can have a null `user_id`.

Startup calls `Base.metadata.create_all`, which creates missing tables. Schema changes to existing columns require a migration strategy. Seed data is inserted when there are no users. UTC timestamps are used in the backend. The scheduler serializes the browser-local selection as ISO time, and calendar and card components format times for the viewer, including handling SQLite timestamps returned without an offset.

### Meeting lifecycle and join sequence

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

Meeting inputs are validated in FastAPI/Pydantic and in the form for immediate feedback. API errors are exposed in the UI. Instant creation disables duplicate clicks while it waits and times out after ten seconds if the server is slow. After a client timeout, the server may still have created the room.

### HTTP API contracts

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
| POST | `/{code}/join` | 201 | Insert a waiting guest. An ended meeting rejects join with 400. |
| POST | `/{code}/start` | 200 | Start or enter as owner. Personal Room can reopen after ending. |
| GET | `/{code}/participants` | 200 | Read attendance rows by meeting code. |
| PATCH | `/{code}/mute-all` | 200 | Set non-host participants’ mute flag as owner. |
| PATCH | `/{code}/participants/{id}/admit` | 200 | Admit a waiting guest as owner. |
| PATCH | `/{code}/participants/{id}/rename` | 200 | Update the display name. Renaming a host requires the meeting owner. |
| DELETE | `/{code}/participants/{id}` | 204 | Remove a participant as owner. |
| POST | `/{code}/end` | 200 | End the meeting and close active attendance as owner. |
| POST | `/{code}/recordings` | 201 | Upload a multipart WebM and persist its metadata. |
| GET | `/{code}/recordings` | 200 | List saved recording metadata, newest first. |

For a schedule, the API accepts `title`, optional `description`, `scheduled_at` as an ISO timestamp, and `duration_minutes`. The API accepts durations from 5 to 480 minutes. The scheduler requires a minimum of 15 minutes and validates that the start is in the future. ID and invite are returned by the server. The meeting details route returns host display information without their login email.

</details>

<details>
<summary><strong>Account endpoints · Signup, session creation, and revocation</strong></summary>

The paths below are relative to `/api/auth`.

| Method | Path | Success | What it does |
| --- | --- | --- | --- |
| POST | `/signup` | 201 | Create a user, salted password hash, and active session. |
| POST | `/signin` | 200 | Verify credentials and issue a new session. |
| GET | `/me` | 200 | Return the current bearer’s profile, or return 401 for a missing or invalid session. |
| POST | `/signout` | 204 | Revoke the supplied bearer session. |

</details>

<details>
<summary><strong>Create a scheduled meeting through the API and find it in Upcoming</strong></summary>

From PowerShell with the local backend running, create a meeting two hours ahead in the demo workspace. This adds one row to your local SQLite database.

```powershell
$meetingBody = @{
  title = "README walkthrough"
  description = "Verify the API accepts a meeting description."
  scheduled_at = (Get-Date).ToUniversalTime().AddHours(2).ToString("o")
  duration_minutes = 30
} | ConvertTo-Json

$createdMeeting = Invoke-RestMethod -Method Post `
  -Uri "http://localhost:8000/api/meetings/schedule" `
  -ContentType "application/json" -Body $meetingBody

$createdMeeting | Select-Object meeting_code, status, invite_link
(Invoke-RestMethod "http://localhost:8000/api/meetings/upcoming") |
  Where-Object { $_.meeting_code -eq $createdMeeting.meeting_code }
```

The response includes the generated code and invite link. Reopen the returned link to try the guest path, or start the meeting from the demo owner’s Upcoming list. The form and this API example write to the same meeting table.

</details>

### WebSocket room protocol

The room socket accepts JSON messages at `/ws/meetings/{code}`. A socket registers `participantId` and, for a signed-in host, the account token in a registration frame. The backend checks the participant’s meeting, the active attendance record, and account ownership for host registration. The server consumes registration frames and keeps the token out of room broadcasts. Clients use API refreshes as the source of truth for participant data after lifecycle events.

| Message family | What moves over the socket | Why it exists |
| --- | --- | --- |
| `register-participant` | Participant ID and optional account token | Bind the socket to attendance for room actions and disconnect handling. |
| `participant-joined`, `participant-admitted`, `participant-removed`, `participant-renamed` | Room event and, when relevant, participant ID or display name | Refresh client room state after HTTP mutations. Admission and removal notifications require the authorized host when emitted by a client. |
| `host-settings`, `mute-all`, `ask-all-unmute`, `meeting-ended` | Control values and lifecycle notifications | Synchronize meeting UI across participants. The server checks the host for `host-settings`, `mute-all`, and `meeting-ended`. Clients handle the unmute prompt. |
| `webrtc-hello`, `webrtc-hello-reply`, `webrtc-offer`, `webrtc-answer`, `webrtc-ice` | Peer IDs, SDP, ICE candidates, and media flags | Connect browser pairs and negotiate media. A target ID identifies the intended recipient for directed frames. |
| `webrtc-media-state`, `webrtc-bye` | Video, microphone, share flags, or peer departure | Update tiles and release the peer when it leaves. |
| `chat`, `reaction` | Message text or emoji plus sender metadata | Show short-lived conversation and reaction events across the room. |
| `annotate-op`, `annotate-permission`, `whiteboard-state` | Drawing operations, annotation permission, or board visibility | Align viewers on the same shared stage and coordinate edits. |
| `caption`, `recording-state` | Caption text and finality metadata, or recording indicator | Synchronize subtitles and recording state without pushing the raw audio to the signaling channel. |

The server broadcasts by room. The WebRTC client filters directed messages using `to` and ignores its own peer ID. Room chat replays up to the last 50 messages to new sockets. On a registered guest’s disconnect the server removes their participant row and announces the change. Host rows stay available until the meeting lifecycle closes them. The in-memory room manager is why the backend container runs **one Uvicorn worker**.

### Media capture and collaboration

**Capture and output.** [`useMeetingMedia`](frontend/src/lib/useMeetingMedia.ts) requests camera and microphone separately. Either device can continue working if the other one fails. Selected input IDs are passed into media constraints. Track cleanup runs when capture is disabled or the component is released. [`useMeetingDevices`](frontend/src/lib/useMeetingDevices.ts) refreshes available devices after the browser exposes them and when devices change. The UI also handles a denied, disconnected, or missing device. Speaker selection uses browser sink routing when available. Remote audio is played separately from muted video elements so voices keep playing as visible tiles change.

**Negotiation.** [`useWebRTC`](frontend/src/lib/useWebRTC.ts) keeps a peer connection per remote browser. The peer with the lexicographically larger ID sends the offer after the hello/hello-reply exchange. This prevents both peers offering as they discover each other. The offer establishes send/receive audio and video transceivers, and the answerer first applies the remote description and attaches local tracks before it answers. Early ICE candidates are buffered until a remote description is set, up to 64 per peer. Later camera and microphone changes use `replaceTrack()`. This keeps the room’s same peer connection when possible. A retry recreates media connections if the browser is waiting for participant audio.

| Media concern | Process | Why it matters |
| --- | --- | --- |
| ICE server selection | Start with Google STUN. Add configured TURN when present, or use the supplied `NEXT_PUBLIC_ICE_SERVERS` array. | STUN helps discover reachable addresses. TURN relays media when the networks prevent a direct path. |
| Track changes | Replace the existing media sender’s track when toggling inputs or sharing. | Keeps the previously negotiated audio/video slots stable through device and source changes. |
| Permission and playback | Report capture failures by device. Play incoming audio through a separate element and expose an **Enable Audio** action after autoplay failure. | Camera access, microphone input, network connectivity, and speaker output can fail independently. |
| Cleanup | Stop captured tracks, close peer connections, and release local media when leaving or after capture ends. | Frees browser resources and updates what other participants see. |

<details>
<summary><strong>Read the WebRTC handshake from discovery to playback</strong></summary>

```mermaid
sequenceDiagram
    participant A as Browser A
    participant W as Room socket
    participant B as Browser B
    B->>W: webrtc-hello
    W-->>A: Relay peer discovery
    A->>W: webrtc-hello-reply
    W-->>B: Relay peer ID and media state
    Note over A,B: Larger peer ID offers. This example uses A.
    A->>A: Create audio and video transceivers
    A->>W: webrtc-offer
    W-->>B: Relay SDP offer
    B->>B: Apply offer then attach local tracks
    B->>W: webrtc-answer
    W-->>A: Relay SDP answer
    A->>A: Apply answer and drain queued ICE
    A<<->>B: Exchange media over the selected ICE path
```

ICE candidates can travel in parallel with the offer and answer. Each side queues early candidates until the matching remote description exists. If audio fails after the peers connect, check the remote playback element and speaker selection. If peers never connect across networks, inspect the ICE path and TURN configuration.

</details>

<a id="canvas-and-nlp-architecture"></a>

### Annotation and transcript processing

**Participant share.** The room obtains the stream with `getDisplayMedia()` and conditionally requests that the browser keep focus in the meeting. It replaces the outgoing video track with the share, signals sharing state, and renders [`ScreenShareStage`](frontend/src/components/ScreenShareStage.tsx). Annotation coordinates are normalized to the visible capture area so the same stroke can be painted at different viewer sizes. Stopping capture detaches the share and restores the camera track when available. The capture stream can contain source audio for a local recording. The WebRTC audio sender carries the meeting microphone.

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

**Canvas synchronization.** A stroke or stamp is represented in normalized coordinates instead of screen pixels, allowing each browser to draw against its own stage dimensions. Drawing can update the local canvas immediately. The room relays segments, stamps, and clears, and also carries the presenter’s annotation permission. Pointer movement, spotlight, and undo/redo remain local. Saving an annotated screenshot downloads a PNG from the stage.

**Recording.** The recording client creates a `MediaStream` from the local screen share or camera and microphone. `MediaRecorder` produces chunks. On stop, the client assembles a WebM blob and uploads it with `FormData`. The API writes the file under `RECORDINGS_DIR` and stores the filename, URL, size, and timestamps. Static serving exposes the file under `/recordings/`. The browser needs to finish the upload successfully for a recording to appear in server storage.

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

#### How the browser extracts takeaways

1. **Normalize.** Convert Devanagari digits and recognized number words to a common form, separate combined numbers and units, and drop common filler words. A caption stays associated with its speaker.
2. **Split and classify.** Split speech into clauses and look for decision, commitment, or question keywords across English, Hindi, and Hinglish. For eligible keywords, the classifier also compares spelling using normalized Levenshtein similarity, with a `0.75` cutoff. This can recover some recognition mistakes.
3. **Rank and deduplicate.** The ranker uses content-word frequency, intent, and dates or numbers to prioritize clauses. A separate `0.78` similarity threshold filters near-duplicate excerpts. Results include up to six topics and five executive summary bullets.
4. **Format locally.** Export a `.txt` brief with the meeting context and any available summary, decisions, actions, questions, key details, recent chat, and personal notes. Extraction and formatting run in the browser. The browser’s recognition engine may use its own online service to generate the underlying transcript.

### Identity, access, and scope

Signup normalizes the email and stores a 16-byte random salt and a `scrypt` password hash under a user ID. Sign-in uses `hmac.compare_digest` to compare the derived hash and issues a URL-safe bearer token from 32 random bytes. The backend allows two password hashes at a time and returns `429` when those slots are occupied. SQLite stores a SHA-256 digest of that token, its user ID, and a 12-hour expiry. The temporary browser token stays in `sessionStorage`. Server-owned meeting actions check the bearer account against `Meeting.host_id`. Selected live host messages also verify the registered participant and owner. Signup, sign-in, and profile responses avoid storing credentials in cache.

The default workspace deliberately allows evaluators to act as the seeded owner without login. Meeting lookup, guest joining, and code-based invitation are part of the demo design. Keep permissions claims scoped to what the code enforces.

| Boundary | What is implemented | Where the demo scope ends |
| --- | --- | --- |
| **Authentication** | Optional password-based signup, sign-in, expired-session rejection, and sign-out revocation. | No account verification, password reset, or organization identity provider. Demo host authority intentionally uses the default account. |
| **Meeting authority** | Backend owner checks for start, end, admit, remove, mute-all, and host rename. | Schedule metadata such as passcodes, repeat rules, encryption presets, and persisted room-lock policy are outside enforcement. |
| **Room messaging** | Room-based WebSocket fan-out and checks on selected host events. | Guest registration and ordinary room messages assume a trusted demo context. |
| **Recording access** | Recording endpoints and static serving are disabled by default. | Enable them only in a trusted local environment. The optional static route has no per-file authenticated download gate. |
| **Local browser features** | Chat threads, contacts, notes, and settings can persist in one browser. | These stores are scoped to the browser profile and origin. |
| **Speech and media** | Device handling, remote audio, and browser recognition with recovery UI. | Browser support, autoplay, input signal, network access, and installed language packs affect real-device results. Browser recognition may rely on a browser-provided online service. |

SQLite and a single signaling process keep the assignment’s deployment small. SQLite has a single-writer constraint. Mesh media sends a stream to each connected peer, so per-user upstream work grows with the number of peers. More workers would require shared room coordination. Larger calls would benefit from a media server. These choices describe the evaluation build’s operating envelope.

<details>
<summary><strong>Follow an owner’s credentials from signup to room access</strong></summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Auth routes
    participant D as SQLite
    participant R as Meeting route
    B->>A: Sign up with name, email, and password
    A->>A: Normalize email and derive salted scrypt hash
    A->>D: Save user and credentials
    A->>D: Save bearer digest and expiry
    A-->>B: Return account and temporary bearer
    B->>B: Save bearer in sessionStorage
    B->>R: Start or moderate a meeting
    R->>D: Resolve valid session and check host_id
    D-->>R: Return account and meeting owner
    R-->>B: Apply owner action or return an error
    B->>A: Sign out
    A->>D: Delete bearer digest
```

</details>

### Configuration and deployment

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
| `ENABLE_RECORDINGS` | Backend | Set to `true` to enable recording uploads, listings, and static downloads on a trusted local instance. Defaults to off. |
| `NEXT_PUBLIC_ENABLE_RECORDINGS` | Frontend build/dev process | Set to `true` to show recording controls on a trusted local instance. Defaults to off. Enable it together with the backend flag. |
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

### Verification and assignment coverage

The verification rows below give a concrete way to evaluate each flow against the assignment. Where a feature depends on external browser services or hosting, test it on the same browser and deployment that the evaluator will use.

| Requirement | Where to start | What to verify |
| --- | --- | --- |
| Dashboard | [Home](http://localhost:3000/) | The three actions are easy to find. Upcoming and Recent show API data and communicate loading, empty, or failed requests. |
| Instant meeting | New meeting | The server generates a fresh ID and invite, then the owner enters as host. |
| Guest join | Join dialog or invite link in a separate browser | An invalid code produces a clear error. An anonymous guest supplies a name and arrives in the waiting room. The guest stays a guest when using the host’s name. |
| Schedule | Schedule dialog or weekly calendar | Save a description with a future date and duration. Open the generated invite and verify the meeting and description remain available after reload. |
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

There is no separate automated end-to-end test suite in this checkout. For an isolated API smoke test, point the backend at a separate SQLite path and use [Swagger](http://localhost:8000/docs) to create, fetch, join, admit, end, and list the room. An isolated browser test can use simulated camera/microphone inputs to verify signaling, tracks, and playback. Physical devices and cross-network connectivity require a real two-device call. A simulated caption result can verify UI and fallback behavior. Use a real microphone and browser speech service to test live recognition.

</details>

<a id="troubleshoot-by-symptom"></a>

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
