# Daylist

A single-user task dashboard built with React, Vite, Node.js and SQLite. The interface uses translucent panels, a twilight landscape and locally bundled fonts.

![Daylist desktop overview](docs/preview.webp)

## Run locally

Use Node.js 24.2+ and npm. From the repository root run

```sh
npm ci
npm test
npm run build
npm start
```

Open [Daylist](http://127.0.0.1:3000). The Node process serves the compiled frontend and the JSON API on one port. For live UI edits keep the backend running on port 3000 and run `npm run dev -w frontend` in another terminal.

## Features

- **Overview** shows project labels, priorities, due dates and progress for the filtered task set. Click a title to edit the task, add notes or track subtasks. Type a new project name to create a label.
- **Board** supports drag and drop and a status selector on each card.
- **Calendar** groups tasks by local due date. Select a date and use the plus beside its agenda to schedule a task. Unscheduled items have their own view.
- **Search and filters** work across views. Search includes titles, projects, notes and subtasks.
- **Focus timer** keeps its deadline across page reloads. The timer and display name are local to each browser. Click the avatar to edit the name or export a JSON snapshot.

## Data

The local server uses `backend/tasks.sqlite`. Back up existing data before upgrading. The schema migrates on startup, keeping original titles and completion flags. Only brand-new databases get example tasks. Clear examples removes untouched starter rows only. To start empty set `DAYLIST_EXAMPLES=0` on first launch. Set `DB_PATH` to an absolute path to change the SQLite file, and `PORT` to change the default port.

The frontend uses relative URLs. The API supports GET and POST on `/api/tasks`, PUT and DELETE on `/api/tasks/:id` and DELETE on `/api/starters`. Include the current revision on PUT for stale edit detection. Run `npm test` for validation, migration, CRUD and conflict checks.

## Private Linux deployment

This app has one shared database and no account login. It listens on loopback. Access the remote app over SSH. Keep TCP port 3000 private.

The deployment helper requires Bash, tar, OpenSSH and Node.js 24.2+ locally. The remote Linux account needs Bash, tar, Node.js 24.2+ on its non-interactive PATH and a running systemd user manager. Use a non-root user with key-based SSH access. Ensure port 3000 is available on both machines.

```sh
bash scripts/deploy.sh USER@HOST
```

The script builds and tests locally, uploads a new release over SSH, installs or updates the user service and opens a tunnel. Visit [Daylist](http://127.0.0.1:3000) locally while the tunnel is open. Press Ctrl+C to disconnect. Reconnect without redeploying with

```sh
ssh -N -L 127.0.0.1:3000:127.0.0.1:3000 USER@HOST
```

The remote database is `~/.local/share/daylist/tasks.sqlite`. Local data is never uploaded by the helper. To migrate an existing deployment, stop it and copy its backed-up database to that location before first deploy. Each release is kept in its own directory. On the host use `systemctl --user status daylist` to check the service and `journalctl --user -u daylist` for logs. Persistence after logout depends on the server's user lingering settings.
