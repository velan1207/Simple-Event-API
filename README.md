# Event Management API

This project implements an Event Management REST API using Node.js, Express, and PostgreSQL (via Knex).

Features
- Create events (capacity validation)
- Get event details (with registered users)
- Register/cancel registration with constraints (no duplicates, capacity, past events)
- List upcoming events sorted by date then location
- Event stats (registrations, remaining capacity, percentage used)

Setup (Windows PowerShell)

1. Copy `.env.example` to `.env` and adjust DB credentials.
2. Start a PostgreSQL instance. You can use Docker Compose or a local Postgres server.

If using Docker Compose (not included), run your Postgres and set env accordingly.

Install dependencies:

```powershell
npm install
```

Run migrations and seeds:

```powershell
npx knex migrate:latest
npx knex seed:run
```

Start server:

```powershell
npm start
```

API Endpoints

- POST /api/users - create user { name, email }
- POST /api/events - create event { title, start_at (ISO), end_at, location, capacity }
- GET /api/events/:id - get event details and registrations
- POST /api/events/:id/register - register { user_id }
- POST /api/events/:id/cancel - cancel { user_id }
- GET /api/events/upcoming - list upcoming events (sorted)
- GET /api/events/:id/stats - event stats

Tests

```powershell
npm test
```

Interactive UI (simple_event_api)

1. Go to the `simple_event_api` folder:

```powershell
cd "C:\Users\Velan\OneDrive\Desktop\project_assignment(15-10-2025 to 16-10-2025)\simple_event_api"
```

2. Install dependencies and start the server (if you haven't already):

```powershell
npm install
npm start
```

3. Open a browser at http://localhost:3001 to use the interactive UI.

