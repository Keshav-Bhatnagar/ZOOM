# Scaler fullstack assignment

Use the supplied Scaler SDE Fullstack Assignment PDF as the acceptance criteria for this project. Complete and verify the required meeting workflows before expanding bonus features.

## Required stack and workflows

- Use Next.js for the frontend, FastAPI for the Python backend, and SQLite with an original relational schema. Seed the database so evaluators can exercise the app immediately.
- **Dashboard** — Include profile and settings entry points, New Meeting, Join Meeting, Schedule Meeting, and separate Upcoming and Recent meeting views.
- **Instant meeting** — Create a meeting immediately, generate a unique meeting ID and shareable invite link, and open the meeting room.
- **Joining** — Accept a meeting ID or invite link, collect a display name before entry, and validate that the meeting exists.
- **Scheduling** — Collect a title, description, date, time, and duration. Persist the meeting, generate an invite link, and display it under Upcoming meetings.
- Use a default signed-in user for the core workflows.

## Evaluation priorities

- Use Zoom's meeting workflows and interaction patterns as references. Implement them with a visually distinct interface and original code.
- Keep components reusable and separate UI, API, and persistence concerns. Preserve a relational schema the author can explain during evaluation.
- Document setup, the stack, and assumptions in the README. Keep implementation choices understandable enough for the author to explain during an interview.
- Responsive layouts across mobile, tablet, and desktop, login and signup, and host controls such as mute all and remove participant are bonus criteria.

## Submission checklist

- Confirm the public GitHub repository and deployed application are accessible.
- Verify the required workflows against the deployment, including an invite opened in a separate browser and a scheduled meeting appearing in Upcoming meetings.
- Provide both the GitHub repository URL and the deployed application URL in the submission.
