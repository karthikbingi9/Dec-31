# Daylist

A local task manager with a React + Vite interface in `frontend/` and a Node.js HTTP API in `backend/`. Create, edit, complete, filter and delete tasks. SQLite stores the shared list in `backend/tasks.sqlite` across restarts.

## Run locally

Use Node.js 24.2+ and npm. From the repository root run

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:3000. The backend serves the built frontend and API. Set PORT to change the listening port. This single-user app has no authentication and binds to localhost.

## Development

Keep the backend running on port 3000. In another terminal run `npm run dev -w frontend` and open the Vite URL for live reloading. Run `npm test` for the in-memory API test.

GET /api/tasks lists tasks. POST /api/tasks accepts JSON with a title of 1–150 characters. PUT /api/tasks/:id replaces the title and done flag (0 or 1). DELETE /api/tasks/:id removes a task.
