# ParkSense - Real-Time Smart Campus Parking Tracker

ParkSense is a full-stack, real-time web application designed to solve parking congestion and management on the AKTU campus. It provides a live telemetry dashboard, an interactive spatial map, and a reservation system that ensures a seamless parking experience for Students, Faculty, Guards, and Administrators.

## 🌐 Live Deployment

| Component | URL |
|---|---|
| **Frontend (Next.js)** | https://client-rose-xi.vercel.app |
| **Backend API (Express, serverless)** | https://server-six-eta-96.vercel.app |
| **Database** | Prisma Postgres (Vercel Marketplace, managed) |

**Try it instantly:** open the frontend → click **Try Live Demo** (one-click guest login) or **Sign in with Google** (simulator account picker) — no credentials needed.

**Demo accounts:** `student1@parksense.in` / `student123` · `faculty@parksense.in` / `faculty123` · `guard@parksense.in` / `guard123` · `admin@parksense.in` / `admin123`

> 📐 Full system design, data model, and request flows: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

## 🚀 Features

- **Real-Time Spatial Map:** Interactive SVG campus map with 4 zones (Main Gate, Academic Block, Hostel & Canteen, Faculty Block), 90 slots, live occupancy indicators, zone filters, and "Find Nearest" assist.
- **Smart Reservation System:** 15-minute slot holds with countdown timers, auto-expiry release, role-based zone restrictions (students vs faculty), and conflict-safe transactional booking.
- **Scannable QR Gate Passes:** Every reservation issues a real QR code (reservation ID) shown on the success ticket and the live-map reservation card; guards verify it via a camera scanner or manual entry.
- **Guard Gate Console:** QR clearance scanner (camera-based, cross-browser via `html5-qrcode`), tactile override desk, entry/exit logging, and a live queue of active holds.
- **Admin Telemetry Dashboard:** Campus-wide analytics — peak-hour heatmaps, zone utilization, occupancy trends, entry/exit history (30 days seeded), and simulation controls.
- **IoT Sensor Pipeline:** Authenticated device telemetry endpoint (`POST /api/iot/slot-update`) with per-device API keys, stale-reading rejection, heartbeat tracking, and a bundled ESP32 simulator (`npm run dev:iot`).
- **Authentication:** JWT (httpOnly cookie + Bearer), email/password, one-click guest access, phone OTP flow, and Google sign-in (ID-token verification + dev simulator).

## 🛠️ Technology Stack

### Frontend (`client/`)
- **Framework:** Next.js 14 (App Router, React 18), TypeScript
- **Styling:** Tailwind CSS — dark glassmorphic "telemetry HUD" design system
- **State:** Zustand (auth, slots, reservations) + TanStack React Query (server state, 30s polling fallback)
- **Real-time:** socket.io-client (long-running deployments); QR rendering via `qrcode.react`; camera scanning via `html5-qrcode`

### Backend (`server/`)
- **Runtime:** Node.js + Express 4, TypeScript
- **API style:** REST under `/api` — auth, slots, zones, reservations, logs, analytics, dashboard, IoT
- **Database:** Prisma ORM → PostgreSQL (Prisma Postgres on Vercel; SQLite supported for local dev via `file:` URL)
- **Auth:** JWT + bcryptjs password hashing, role middleware (`STUDENT`, `FACULTY`, `GUARD`, `ADMIN`)
- **Validation:** Zod schemas · **Security:** Helmet, CORS allowlist, express-rate-limit
- **Background:** node-cron reservation auto-release (long-running mode), traffic simulator, Winston logging

## 📦 Project Structure

```text
smartparking/
├── client/                  # Next.js frontend
│   ├── src/app/             # Routes: / (landing), /login, /register, /map,
│   │                        #   /reserve, /guard, /admin, /admin/analytics
│   ├── src/components/      # CampusMap, reservation wizard, guard console,
│   │                        #   panels, auth modals, UI kit
│   ├── src/hooks/           # useAuth, useSlots, useReservation, useSocket
│   └── src/store/           # Zustand stores (auth, slot, reservation, UI)
│
├── server/                  # Express backend
│   ├── api/index.ts         # Vercel serverless entry (Express app, no sockets)
│   ├── src/app.ts           # Express app factory (middleware + routes)
│   ├── src/index.ts         # Long-running entry (HTTP + Socket.io + cron + sim)
│   ├── src/controllers/     # auth, slots, zones, reservations, logs,
│   │                        #   analytics, dashboard, iot
│   ├── src/services/        # prisma db client, socket.io, redis cache
│   ├── src/utils/           # cron jobs, lazy reservation expiry, logger, CORS
│   ├── prisma/              # schema.prisma (PostgreSQL), seed.ts
│   └── scripts/             # iot-simulator.mjs, ensure-db.js bootstrap
│
├── docs/ARCHITECTURE.md     # System design & architecture deep-dive
├── render.yaml              # Render blueprint (alternative backend host)
└── package.json             # Monorepo scripts (dev:server, dev:client, dev:iot)
```

## 💻 Local Development

### Prerequisites
- Node.js 18+
- npm

### Setup

```bash
# Install dependencies
npm run install:all

# Configure environment
cp server/.env.example server/.env        # set DATABASE_URL, JWT_SECRET, IOT_MASTER_KEY
cp client/.env.example client/.env.local   # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SOCKET_URL

# Database (PostgreSQL — e.g. docker-compose.yml postgres, or Prisma Postgres)
cd server
npx prisma generate
npx prisma db push
npx ts-node prisma/seed.ts                # demo data: users, 90 slots, 30 days of logs

# Run everything
npm run dev:server    # API on :5000 (nodemon + Socket.io + cron + simulator)
npm run dev:client    # Next.js on :3000
npm run dev:iot       # optional: ESP32 sensor telemetry simulator
```

For **SQLite local dev**, set `DATABASE_URL="file:./dev.db"` — note the schema provider is `postgresql`, so use Postgres for day-to-day work (docker-compose includes a ready-made instance).

## 🔌 API Overview

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` `/login` `/logout` `/google` `/guest` `/otp/send` `/otp/verify` | public | Authentication |
| GET | `/api/auth/me` | JWT | Current user |
| GET | `/api/slots` `/api/zones` | public | Live occupancy (cached, socket-pushed) |
| PATCH | `/api/slots/:id/status` | GUARD/ADMIN | Manual slot override |
| POST/DELETE | `/api/reservations` `/api/reservations/:id` | JWT | Create/cancel 15-min hold |
| GET | `/api/reservations/mine` `/active` | JWT / GUARD+ | My hold / gate queue |
| POST | `/api/logs` `/api/logs/verify-qr` | JWT / GUARD | Entry/exit logging, QR fulfillment |
| GET | `/api/analytics/*` `/api/dashboard/*` | JWT | Telemetry & reports |
| POST | `/api/iot/slot-update` | device key | Sensor telemetry ingress |
| GET | `/api/iot/devices` `/health` | ADMIN | Sensor fleet status |

## 🚢 Deployment

- **Frontend:** Vercel project `client` — auto-deploys from `client/` (`vercel --prod`)
- **Backend:** Vercel project `server` — `api/index.ts` serverless function + Prisma Postgres (`vercel --prod` from `server/`)
- **Database:** Prisma Postgres (Vercel Marketplace) — `DATABASE_URL` / `DATABASE_URL_POOLED` env vars
- **Alternative:** `render.yaml` Blueprint deploys the long-running Express server (Socket.io + cron + persistent SQLite disk) — see `docs/ARCHITECTURE.md` for trade-offs.

### Required env vars

**Client:** `NEXT_PUBLIC_API_URL` (e.g. `https://<api>.vercel.app/api`), `NEXT_PUBLIC_SOCKET_URL`

**Server:** `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `ALLOWED_ORIGINS` (optional extra CORS origins; `*.vercel.app` allowed by default), `ALLOW_GOOGLE_SIMULATOR=true` (demo Google picker), `IOT_MASTER_KEY` (sensor simulator)

## ⚠️ Production notes (serverless mode)

- Socket.io requires a long-running server — on Vercel, clients fall back to React Query polling (30s). Deploy via `render.yaml`/Docker for true push updates.
- Reservation auto-expiry runs lazily inside `GET /api/slots` (`src/utils/expire.ts`) instead of cron.
- Traffic simulation and the IoT simulator are long-running processes — run `scripts/iot-simulator.mjs` against the API URL to emulate sensors.
