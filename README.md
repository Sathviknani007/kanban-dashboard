# FlowBoard — Collaborative Kanban Board & Analytics Dashboard

A full-stack, real-time collaborative Kanban Board built with **React, Redux Toolkit, Tailwind CSS, `@hello-pangea/dnd`, Recharts**, **Node.js, Express, Socket.io**, and **PostgreSQL + Prisma ORM**.

## Features

- **JWT Authentication & Workspace RBAC**: Register/login with bcrypt-hashed passwords and Bearer JWT tokens. Create workspaces, invite team members by email, and enforce `Admin` vs. `Member` permissions across all endpoints.
- **Interactive Drag-and-Drop Kanban Board**: Three workflow columns (`Pending`, `Processing`, `Done`) powered by `@hello-pangea/dnd` with optimistic Redux state updates and serializable PostgreSQL transactions to prevent duplicate `order` indices during concurrent moves.
- **Rich Task Management**: Rich text descriptions (sanitized server-side), priorities (`Low`, `Medium`, `High`, `Urgent`), UTC due dates with automatic overdue detection, assignee selection, subtasks checklist, and task comment threads.
- **Real-Time Collaboration (Socket.io)**: Authenticated WebSocket rooms per workspace broadcasting `task_created`, `task_updated`, `tasks_reordered`, and `task_deleted` events to connected clients without page reloads.
- **Analytics & Productivity Dashboard**: Live KPI strip (Total, Pending, In Progress, Completed, Overdue, Completion %) plus Recharts **Tasks Completed Over Time** line chart and **Task Distribution by Assignee** pie chart.

## Project Structure

```text
kanban-board/
├── docker-compose.yml        # PostgreSQL 16 service
├── package.json              # Root convenience scripts
├── server/
│   ├── prisma/
│   │   ├── schema.prisma     # PostgreSQL + Prisma data model
│   │   └── seed.js           # Demo seed script
│   ├── src/
│   │   ├── config/           # Environment & Prisma client
│   │   ├── middleware/       # JWT auth & Workspace RBAC guards
│   │   ├── routes/           # Auth, Workspace, Task, Subtask, Comment, Analytics APIs
│   │   ├── services/         # Concurrency-safe task ordering & analytics computation
│   │   ├── socket/           # Socket.io JWT auth & workspace room broadcasting
│   │   ├── utils/            # Normalization, XSS sanitization, error handling
│   │   ├── app.js            # Express app factory
│   │   └── index.js          # HTTP + Socket.io entrypoint
│   └── tests/                # Jest + Supertest + Socket.io integration & unit tests
└── client/
    ├── src/
    │   ├── api/              # Axios client with JWT interceptor
    │   ├── components/       # KanbanBoard, TaskModal, AnalyticsDashboard, AuthPage, etc.
    │   ├── socket/           # Socket.io client wrapper
    │   ├── store/            # Redux Toolkit slices (auth, workspaces, tasks)
    │   ├── test/             # Vitest + React Testing Library tests
    │   └── utils/            # Task helpers & UTC overdue calculations
    └── vite.config.js
```

## Quick Start

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Configure & Start Backend
```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed   # Optional: creates alice@kanban.dev / bob@kanban.dev (password123)
npm run dev
```

### 3. Configure & Start Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

## API Reference

- `POST /api/auth/register` — Register user (`{ email, password, name?, role? }`) → `201 { token, user }`
- `POST /api/auth/login` — Authenticate (`{ email, password }`) → `200 { token, user }` or `401`
- `GET /api/workspaces` — List authenticated user's workspaces
- `POST /api/workspaces` — Create workspace (`{ name, description? }`)
- `POST /api/workspaces/:id/invite` — Invite user by email (`Admin` only)
- `GET /api/workspaces/:id/tasks` — List tasks in workspace (`200 Task[]`, `403` for non-members)
- `POST /api/workspaces/:id/tasks` — Create task (emits `task_created`)
- `PUT /api/tasks/:id` — Update task details, `status`, and positional `order` (emits `task_updated`)
- `DELETE /api/tasks/:id` — Delete task (emits `task_deleted`)
- `POST /api/tasks/:id/subtasks` — Add checklist item
- `POST /api/tasks/:id/comments` — Add comment
- `GET /api/workspaces/:id/analytics` — Productivity KPIs, completion trend, assignee distribution

## Running Tests

```bash
# Backend tests (Jest + Supertest + Socket.io)
npm run test:server

# Frontend tests (Vitest + React Testing Library)
npm run test:client

# Frontend production build check
npm run build
```
