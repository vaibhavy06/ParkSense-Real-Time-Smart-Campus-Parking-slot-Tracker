# ParkSense — System Design & Architecture

## 1. High-Level Architecture

```text
                        ┌─────────────────────────────────────────────┐
                        │           CLIENT (Next.js 14)              │
                        │  Landing · Login/Register · Map HUD         │
                        │  Reserve Wizard · Guard Console · Admin     │
                        │                                             │
                        │  Zustand stores ── React Query ── socket.io │
                        └───────┬───────────────────────┬─────────────┘
                                │ HTTPS REST (/api/*)   │ WebSocket (long-running only)
                                ▼                       ▼
                        ┌─────────────────────────────────────────────┐
                        │      SERVER (Express 4 + TypeScript)        │
                        │                                             │
                        │  src/app.ts  ──►  /api router               │
                        │    ├─ helmet · cors · rate-limit            │
                        │    ├─ auth (JWT cookie + Bearer)            │
                        │    ├─ controllers: auth slots zones         │
                        │    │   reservations logs analytics iot      │
                        │    └─ services: prisma · socket · redis     │
                        │                                             │
                        │  src/index.ts (long-running mode only):     │
                        │    Socket.io · cron auto-expiry · simulator │
                        └───────┬─────────────────────────────────────┘
                                │ Prisma ORM (pg / sqlite)
                                ▼
                        ┌─────────────────────────────────────────────┐
                        │   DATABASE — Prisma Postgres (prod)         │
                        │   User · Zone · Slot · Reservation ·        │
                        │   EntryLog · SensorDevice                   │
                        └─────────────────────────────────────────────┘

   IoT sensors (ESP32) ──POST /api/iot/slot-update──► slot status flips
   ──► cache invalidated ──► socket broadcast ──► all clients update live
```

**Two deployment profiles share the same codebase:**

| Profile | Entry | Realtime | DB | Use |
|---|---|---|---|---|
| **Serverless (Vercel)** | `api/index.ts` → `src/app.ts` | React Query 30s polling fallback | Prisma Postgres | Current production |
| **Long-running** | `src/index.ts` (HTTP + Socket.io + cron + simulator) | Socket.io push | SQLite/Postgres on disk | Render blueprint, Docker, local dev |

`src/app.ts` is the framework-agnostic Express app; `src/index.ts` wraps it with `http.Server`, Socket.io, cron jobs, and the traffic simulator — so serverless functions never pay for (or break on) websockets/intervals.

## 2. Data Model (Prisma)

```text
User ────────────────┐
  id, name, email*, phone*, password(hash), role, vehicleNo
                     │ 1:N
Zone ──── 1:N ──► Slot ──── 1:N ──► Reservation (id, userId, slotId,
  name, totalSlots,      slotCode, status, x, y, isDisabled   expiresAt, status)
  allowedRoles(CSV)                                     │
        ▲                                                │ N:1
SensorDevice.deviceId ──► slotId (optional binding)      ▼
                                     EntryLog (slotId, userId?, vehicleNo,
                                              action ENTRY|EXIT, timestamp)
```

- `Slot.status ∈ {AVAILABLE, OCCUPIED, RESERVED}` — `RESERVED` = active 15-min hold.
- `Reservation.status ∈ {ACTIVE, FULFILLED, EXPIRED, CANCELLED}`.
- `SensorDevice.apiKeyHash` = SHA-256 of device key; shared `IOT_MASTER_KEY` also accepted for the bundled simulator.

## 3. Core Workflows

### 3.1 Authentication
- **Email/password** → `POST /api/auth/register|login` → bcryptjs hash verify → JWT signed (httpOnly cookie + Bearer token returned for `Authorization` header).
- **Guest** → `POST /api/auth/guest` creates a `guest_*` STUDENT user — powers the one-click demo.
- **Google** → `POST /api/auth/google`: real path verifies the ID token via `oauth2.googleapis.com/tokeninfo` (audience-checked against `GOOGLE_CLIENT_ID` when set); dev path accepts a `profile` payload when `ALLOW_GOOGLE_SIMULATOR=true` or non-production.
- **OTP** → `/api/auth/otp/send|verify` phone-based login.
- Role enforcement via `requireRole([...])` middleware on guarded routes; zone-level `allowedRoles` CSV adds a second layer inside reservation creation.

### 3.2 Reservation lifecycle (the "Transaction Lock")
```text
Pick zone → pick slot → ConfirmStep (vehicle plate)
  → POST /api/reservations
      ├─ reject if user already holds an ACTIVE reservation
      ├─ role/zone permission checks (students ✗ faculty zone, etc.)
      ├─ prisma.$transaction: re-check AVAILABLE → slot=RESERVED → create hold (expiresAt = now+15m)
      ├─ invalidate cache → emitSlotUpdate(RESERVED)
  → SuccessScreen: big slot code + real QRCodeSVG(reservation.id) + countdown
  → QR also rendered in MyReservationCard on /map for the whole hold
Expiry paths:
  ├─ cron (long-running): every 60s mark EXPIRED + slot=AVAILABLE + socket emit
  ├─ lazy (serverless): expireOverdueReservations() inside GET /api/slots
  ├─ guard verify-qr on an expired ticket → EXPIRED + slot released inline
  └─ sensor reports vacant → ACTIVE holds on that slot marked EXPIRED
```

### 3.3 Guard gate clearance
- Guard opens `/guard` → **QR Clearance Scanner** tab.
- Camera scan (`html5-qrcode`, works in all browsers) or manual ticket ID / "Scan Clearance" on a queued hold → `POST /api/logs/verify-qr { ticketId }`.
- Server validates reservation ACTIVE + unexpired → `FULFILLED`, slot → `OCCUPIED`, EntryLog created, caches invalidated, socket broadcast.
- **Tactile Override Desk** tab: manual ENTRY/EXIT/status override via `/api/logs` and `/api/slots/:id/status`.

### 3.4 IoT telemetry ingress
```text
ESP32 device ──POST /api/iot/slot-update──►
  { deviceId, slotId|slotCode, occupied, timestamp, apiKey }
  → authenticateDevice (per-device SHA-256 key or IOT_MASTER_KEY)
  → reject stale readings (>10 min), unknown devices, bad keys (401)
  → idempotent no-op if state unchanged; RESERVED slots can't be vacated by sensors
  → transaction: slot status + EntryLog(SENSOR-<device>) + release holds on EXIT
  → heartbeat update (lastSeenAt/isOnline) → invalidate cache → emitSlotUpdate
GET /api/iot/health|devices (ADMIN) → online/offline fleet status
```
`server/scripts/iot-simulator.mjs` replays realistic telemetry every 8s (`npm run dev:iot`).

### 3.5 Analytics
`/api/analytics/*` + `/api/dashboard/*` aggregate `EntryLog` (peak hours, zone utilization, 30-day trends) rendered with Recharts heatmaps/timelines in `/admin` and `/admin/analytics`.

## 4. Cross-Cutting Concerns

- **Caching:** Redis optional (`ioredis`) — `parksense:slots|zones` keys, 5s TTL; automatic fallback to direct DB when `REDIS_URL` is absent (current production path).
- **Realtime:** Socket.io rooms `campus` + `zone:<id>`; events `slot:update`, `zone:update`, `reservation:expired`. Client keeps a ref-mirrored latest reservation so handlers never go stale.
- **Rate limiting:** 500 req/15min per IP on `/api`.
- **Security:** Helmet headers, strict CORS allowlist (`isAllowedOrigin`: localhost, legacy + `*.vercel.app`, `ALLOWED_ORIGINS` env), bcryptjs hashing, JWT expiry, no key material exposed (`apiKeyHash` stripped from device lists).
- **Resilience:** React Query retries + 30s polling; apiFetch surfaces server `error` strings; socket `connect_error` is non-fatal.

## 5. Deployment Topology (current production)

```text
Browser ──► client-rose-xi.vercel.app      (Next.js static + serverless funcs)
                │  NEXT_PUBLIC_API_URL = https://server-six-eta-96.vercel.app/api
                ▼
        server-six-eta-96.vercel.app      (Vercel serverless: api/index.ts)
                │  DATABASE_URL(_POOLED) → Prisma Postgres (Vercel Marketplace)
                ▼
        db.prisma.io Postgres             (User/Zone/Slot/Reservation/EntryLog/SensorDevice)
```

Env vars — client: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` · server: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `ALLOWED_ORIGINS`, `ALLOW_GOOGLE_SIMULATOR`, `IOT_MASTER_KEY`.

## 6. Known Limitations & Scaling Path

| Limitation (serverless) | Mitigation / upgrade path |
|---|---|
| No WebSocket push | 30s React Query polling; move backend to Render/Docker for Socket.io |
| No cron | Lazy expiry in `GET /api/slots` (`utils/expire.ts`) |
| No persistent process | Simulation + `iot-simulator.mjs` run externally against the API |
| Serverless cold starts | Prisma Postgres pooled URL; keep functions warm or use Render |
| Single-region | Vercel functions + managed PG are already multi-AZ |

**Scaling path:** the long-running profile (`src/index.ts`) is production-shaped — deploy `server/` to Render (`render.yaml` ships a persistent-disk SQLite blueprint) or any Node host; point the same frontend env vars at it and Socket.io/cron/simulator activate automatically.
