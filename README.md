# ParkSense - Real-Time Smart Campus Parking Tracker

ParkSense is a full-stack, real-time web application designed to solve parking congestion and management on the AKTU campus. It provides a live telemetry dashboard, an interactive spatial map, and a reservation system that ensures a seamless parking experience for Students, Faculty, Guards, and Administrators.

## 🚀 Features

- **Real-Time Spatial Map:** A stunning, interactive, and responsive SVG-based campus map showcasing parking zones (Main Gate, Academic Block, Hostel & Canteen, Faculty Block) with live availability indicators.
- **Smart Reservation System:** Users can place a 15-minute hold on a parking slot. The slot automatically expires and returns to the general pool if the user does not arrive in time.
- **Role-Based Access Control (RBAC):**
  - **Student:** Can view availability and reserve slots in designated general zones.
  - **Faculty:** Has exclusive access to reserve and view slots in the Faculty Block.
  - **Guard:** Can manage live entries/exits, verify reservations via QR/Number Plates, and manually toggle slot statuses.
  - **Admin:** Has full access to view advanced analytics (peak hours, occupancy trends, zone utilization) and system simulations.
- **Live Telemetry & Sockets:** Powered by Socket.io, the application instantly broadcasts slot status changes across all connected clients without needing a page refresh.
- **Authentication & Security:** Robust JWT-based authentication stored in `httpOnly` cookies ensures secure sessions, along with a Google Login simulator and OTP-based login methods.

## 🛠️ Technology Stack

### Frontend (Client)
- **Framework:** [Next.js](https://nextjs.org/) (App Router, React 18)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) (Deep-space dark glassmorphic design)
- **State Management:** [Zustand](https://zustand-demo.pmnd.rs/) (Client-side state) & React Query (Server-state synchronization)
- **Icons:** Lucide React
- **Graphics:** Custom SVG layouts and CSS micro-animations

### Backend (Server)
- **Framework:** Node.js with [Express.js](https://expressjs.com/)
- **Database ORM:** [Prisma](https://www.prisma.io/)
- **Database Engine:** SQLite (Development) / PostgreSQL (Production ready)
- **Real-Time Engine:** [Socket.io](https://socket.io/)
- **Authentication:** JSON Web Tokens (JWT) & bcrypt for password hashing
- **Caching:** Redis integration available for high-throughput scaling

## 📦 Project Structure

The repository is structured as a monorepo containing both the client and the server:

```text
smartparking/
├── client/                 # Next.js Frontend Application
│   ├── src/app/            # App Router pages (Map, Auth, Admin, Guard, etc.)
│   ├── src/components/     # Reusable UI components (Map SVG, HUDs, Overlays)
│   ├── src/hooks/          # Custom React Query hooks (useAuth, useReservation)
│   ├── src/store/          # Zustand state managers
│   └── tailwind.config.ts  # Tailwind UI token definitions
│
├── server/                 # Express.js Backend API
│   ├── prisma/             # Database schema and seed scripts
│   ├── src/controllers/    # API logic (auth, reservations, slots, logs)
│   ├── src/middleware/     # Security and role-verification middlewares
│   ├── src/routes/         # API endpoint definitions
│   └── src/index.ts        # Server entry point & Socket.io setup
└── README.md
```

## 💻 Getting Started (Local Development)

### Prerequisites
- Node.js (v18+)
- npm or yarn

### 1. Install Dependencies
Install dependencies for both the frontend and the backend.
```bash
# In the root directory (if you have a root package.json)
npm install

# Or manually:
cd client && npm install
cd ../server && npm install
```

### 2. Configure Environment Variables
Ensure you have the required `.env` files set up.

**Backend (`server/.env`):**
```env
PORT=5000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your_super_secret_jwt_key"
NODE_ENV=development
```

**Frontend (`client/.env.local`):**
```env
NEXT_PUBLIC_API_URL="http://localhost:5000/api"
NEXT_PUBLIC_SOCKET_URL="http://localhost:5000"
```

### 3. Initialize the Database
Run Prisma migrations and seed the database with mock slots, zones, and users.
```bash
cd server
npx prisma generate
npx prisma db push
npm run prisma:seed
```

### 4. Run the Application
You can run both servers simultaneously.

**Start the Backend API (runs on port 5000):**
```bash
cd server
npm run dev
```

**Start the Frontend Next.js app (runs on port 3000):**
```bash
cd client
npm run dev
```

Visit `http://localhost:3000` in your browser.

## 👥 Default Seeded Accounts
You can test the application using the following seeded accounts:
- **Admin:** `admin@parksense.in` / `admin123`
- **Faculty:** `faculty@parksense.in` / `faculty123`
- **Student:** `student1@parksense.in` / `student123`
- **Guard:** `guard@parksense.in` / `guard123`

## 🎨 Design Philosophy
ParkSense utilizes a "Deep-Space Dark Glassmorphic" design language. It emphasizes clear, neon-accented telemetry data layered over frosted glass panels to give users an immediate, high-tech understanding of the campus parking situation at a glance.

## 🔒 Security
- All sensitive API routes are strictly protected by `authenticateToken` middleware.
- Passwords are salted and hashed using `bcrypt`.
- Authentication state is persisted securely using `httpOnly`, `SameSite=lax` browser cookies to prevent XSS attacks.

## 🌐 Live Deployment

| Component | URL |
|---|---|
| **Frontend (Next.js)** | https://client-rose-xi.vercel.app |
| **Backend API (Express)** | https://server-six-eta-96.vercel.app |
| **Database** | Prisma Postgres (Vercel Marketplace, serverless Postgres) |

**Quick access:** click **Try Live Demo** on the landing page for one-click guest access — no credentials needed. Demo accounts are listed below.

## 🏗️ System Architecture

ParkSense is a real-time IoT-enabled campus parking platform built as a TypeScript monorepo.

```mermaid
flowchart LR
    subgraph Clients
        Browser["Web Browser<br/>(Next.js 14 SPA)"]
        IoT["IoT Sensors<br/>(ESP32 nodes)"]
    end

    subgraph Vercel["Vercel (Serverless)"]
        FE["Frontend<br/>client-rose-xi.vercel.app<br/>React 18 + Tailwind + Zustand + React Query"]
        API["Backend API<br/>server-six-eta-96.vercel.app<br/>Express.js serverless functions"]
    end

    subgraph Data["Data & Realtime"]
        PG[("Prisma Postgres<br/>Users · Slots · Zones ·<br/>Reservations · EntryLogs · SensorDevices")]
    end

    Browser -->|"REST /api/*<br/>JWT Bearer + httpOnly cookie"| API
    Browser -.->|"Socket.io (local dev only)"| API
    IoT -->|"POST /api/iot/slot-update<br/>deviceId + apiKey"| API
    API --> PG
    API -->|"slot/zone updates"| Browser
```

### Components

- **Frontend (`client/`)** — Next.js 14 App Router, Tailwind CSS glassmorphic UI, Zustand for client state, TanStack Query for server state, Socket.io client for live pushes (falls back to 30s polling on serverless).
- **Backend (`server/`)** — Express.js REST API deployed as a single Vercel serverless function (`api/index.ts` → `src/app.ts`). JWT auth (httpOnly cookies + Bearer), bcryptjs password hashing, Zod validation, helmet + rate limiting, role-based access (STUDENT / FACULTY / GUARD / ADMIN).
- **Database** — PostgreSQL via Prisma ORM (Prisma Postgres on Vercel; SQLite `dev.db` supported locally via the same schema).
- **IoT Layer** — `SensorDevice` registry + `POST /api/iot/slot-update` telemetry endpoint with per-device API keys, stale-reading guards, and `scripts/iot-simulator.mjs` for development.

### Core Flows

1. **Reservation hold:** user picks zone → slot → confirms vehicle plate → `POST /api/reservations` transactionally marks slot `RESERVED` and creates a 15-minute `Reservation`. Overdue holds are released lazily per-request (`expireOverdueReservations`) since serverless has no cron.
2. **Gate clearance:** success screen + map card render a real QR (`qrcode.react`) encoding the reservation ID. Guard scans it via the camera scanner (`html5-qrcode`) or types the ID → `POST /api/logs/verify-qr` marks the reservation `FULFILLED`, slot `OCCUPIED`, and writes an `EntryLog`.
3. **Auth:** email/password, Google sign-in (ID-token verification or simulator behind `ALLOW_GOOGLE_SIMULATOR`), phone OTP, and one-click guest login (`POST /api/auth/guest`).
4. **Analytics:** 30-day seeded `EntryLog` history powers admin dashboards, peak-hour heatmaps, and zone utilization.

### Deployment Topology

- **Frontend:** Vercel project `client` (Next.js static + serverless rendering).
- **Backend:** Vercel project `server` (Express app as `api/index.ts` function, `maxDuration: 30s`, catch-all rewrite).
- **Database:** Prisma Postgres provisioned via Vercel Marketplace; env vars `DATABASE_URL`/`DATABASE_URL_POOLED` injected into the API project.
- **Env vars:** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` (frontend), `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `ALLOWED_ORIGINS`, `ALLOW_GOOGLE_SIMULATOR`, `IOT_MASTER_KEY` (backend).

### Known Serverless Limitations

- Socket.io WebSockets are unavailable on Vercel — clients fall back to React Query polling (30s).
- The traffic simulator and cron jobs only run in long-running mode (`npm run dev:server`); production relies on lazy expiry.
