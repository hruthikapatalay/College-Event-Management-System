<<<<<<< HEAD
# College Event Management System (CEMS)

Enterprise-level full-stack application for managing college events, registrations, attendance, certificates, and reports.

## Architecture

```
Presentation Layer  →  React + TypeScript + Vite + Tailwind + ShadCN UI
Application Layer   →  Express Services, DTOs, Validators
Domain Layer        →  Entities, Permissions, Business Rules
Infrastructure Layer →  Prisma ORM, PostgreSQL, Email, PDF, QR
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, ShadCN UI, Recharts |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL (configurable: MySQL, MongoDB) |
| ORM | Prisma |
| Auth | JWT + Refresh Tokens |
| Docs | Swagger/OpenAPI |
| Deploy | Docker, Docker Compose, Nginx |

## Features

- **Configurable System** — Framework, DB, auth, roles, themes via `config/system.config.json` + DB settings
- **Role-Based Access** — Admin, Coordinator, Student
- **Event Management** — CRUD, publish/cancel, categories, registration limits
- **Attendance** — Manual marking + QR code scanning
- **Certificates** — Auto PDF generation with QR verification
- **Notifications** — Email + in-app (extensible to SMS/WhatsApp)
- **Reports** — Events, attendance, registrations, departments, certificates (CSV export)
- **Dashboards** — Role-specific widgets and charts
- **Search & Filtering** — Global search across students, events, certificates

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 16+ (or use Docker)
- npm or yarn

### 1. Clone & Configure

```bash
cd college-event-management
cp .env.example .env
# Edit .env with your database credentials
```

### 2. Backend Setup

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

Backend runs at `http://localhost:5000`
API Docs at `http://localhost:5000/api-docs`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`

### 4. Docker (Full Stack)

```bash
docker-compose up -d
```

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@college.edu | Password@123 |
| Coordinator | coordinator@college.edu | Password@123 |
| Student | student@college.edu | Password@123 |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | User login |
| POST | `/api/v1/auth/register` | Student registration |
| GET | `/api/v1/events` | List events |
| POST | `/api/v1/events` | Create event |
| POST | `/api/v1/registrations` | Register for event |
| POST | `/api/v1/attendance/mark` | Mark attendance |
| POST | `/api/v1/attendance/qr/generate` | Generate QR session |
| POST | `/api/v1/certificates/generate` | Generate certificates |
| GET | `/api/v1/dashboard` | Role-based dashboard |
| GET | `/api/v1/reports/*` | Various reports |
| GET | `/api/v1/settings` | System settings |

Full documentation: `http://localhost:5000/api-docs`

## Project Structure

```
college-event-management/
├── backend/
│   ├── src/
│   │   ├── config/           # App & Swagger config
│   │   ├── domain/           # Entities, errors, permissions
│   │   ├── application/      # Services (business logic)
│   │   ├── infrastructure/   # Database, external services
│   │   └── presentation/     # Routes, middlewares, controllers
│   ├── prisma/               # Schema, migrations, seed
│   └── tests/
├── frontend/
│   └── src/
│       ├── components/       # UI components
│       ├── pages/            # Route pages
│       ├── layouts/          # Dashboard layout
│       ├── services/         # API client
│       └── stores/           # Zustand state
├── config/                   # System configuration
├── docs/                     # ERD, API docs, deployment
├── database/                 # Migration scripts
├── nginx/                    # Reverse proxy config
└── docker-compose.yml
```

## Configuration

System behavior is controlled via:

1. **Environment variables** (`.env`) — DB, JWT, SMTP, branding
2. **`config/system.config.json`** — Roles, widgets, providers
3. **Database settings table** — Runtime branding, themes

## Testing

```bash
cd backend
npm test
```

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Docker, Vercel, Render/Railway/AWS instructions.

## License

MIT — Suitable for academic projects and portfolio use.
=======
# College-Event-Management-System
>>>>>>> 8e492e017669571c1f13cb3e08ab4525aebce1cf
