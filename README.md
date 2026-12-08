# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Repository:** `itue301-exam-24dcs136-C`  
**Tech Stack:** React (Vite) + Three.js (3D WebGL UI) + Express.js + MongoDB (Mongoose) + `jsonwebtoken` + `bcrypt` + `node-cache` + Node.js `EventEmitter`

---

## Project Architecture

```text
itue301-exam-24dcs136-C/
├── backend/
│   ├── config/          # MongoDB connection & shared node-cache (60s TTL)
│   ├── events/          # ParcelEventEmitter singleton
│   ├── listeners/       # Non-blocking 2s SMS notification listener
│   ├── middleware/      # requestLogger, authGuard, authorize, validateParcel, errorHandler
│   ├── models/          # Customer, Hub, Parcel Mongoose schemas
│   ├── routes/          # /api/v1/auth, /api/v1/hubs, /api/v1/parcels
│   ├── .env.example
│   ├── seed.js          # Seeds 4 hubs (1 non-operational), demo customer & agent, 3 parcels
│   └── server.js        # Express entry point (starts with `node server.js` or `npm start`)
└── frontend/
    ├── src/
    │   ├── api/         # Axios client configured with VITE_API_URL
    │   ├── components/  # NavBar, ProtectedRoute, ParcelCard, Parcel3DScene (Three.js)
    │   ├── context/     # AuthContext (customer, token, role, login, logout, theme)
    │   └── pages/       # LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (React.lazy)
    └── .env.example
```

---

## MongoDB Setup & Seeding

1. Ensure MongoDB Community Server is running locally on `mongodb://127.0.0.1:27017` (or set a MongoDB Atlas URI in `backend/.env`).
2. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_jwt_secret_here
   ```
3. Run the seed script from `/backend` to populate 4 hubs (including 1 non-operational hub), a demo customer, an agent created directly in MongoDB with `role: 'agent'`, and 3 initial parcels:
   ```bash
   cd backend
   npm run seed
   ```
   - **Demo Customer:** `yashvi@swiftparcel.in` / `Customer@123`
   - **Demo Agent:** `agent@swiftparcel.in` / `Agent@123`

---

## Run Instructions

### Backend
```bash
cd backend
npm install
npm start
# or: node server.js
```
The API listens on `http://localhost:5000` (base path `/api/v1`).

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Start Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## Richardson Maturity Model (Task 3)

The SwiftParcel REST API reaches **Level 2 (HTTP Verbs + Resource URIs + Status Codes)** of the Richardson Maturity Model: endpoints are modeled as noun-based resource URIs (`/api/v1/hubs`, `/api/v1/parcels/:id/cancel`), use distinct HTTP verbs (`GET`, `POST`, `PATCH`) matching their semantics, and return accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia control links for next-state transitions.

---

## Lazy Loading Bundle Size Evidence (Task 2)

Measured via `npm run build` (`vite build`) before and after wrapping `AgentPanel` with `React.lazy` + `Suspense`:

| Build Configuration | Main JS Bundle | Gzipped Size | Separate `AgentPanel` Chunk |
| :--- | :--- | :--- | :--- |
| **Before `React.lazy`** (static import) | `index-C1bTaY7R.js` — **842.82 kB** | `237.19 kB` | None (bundled in main JS) |
| **After `React.lazy` + `Suspense`** | `index-B8Uq_1Eo.js` — **839.59 kB** | `236.73 kB` | `AgentPanel-CLzkxInl.js` — **4.75 kB** (`1.93 kB` gzip) |

---

## Hub Cache Response-Time Evidence (Task 5b)

Measured `GET /api/v1/hubs` across 3 `MISS` requests (after cache cold start / `PATCH /api/v1/hubs/:id` invalidation) and 3 `HIT` requests (served from `node-cache`, 60s TTL):

| Trial | `X-Cache: MISS` (MongoDB Query, ms) | `X-Cache: HIT` (In-Memory `node-cache`, ms) |
| :---: | :---: | :---: |
| 1 | `36.57 ms` *(server: `27.19 ms`)* | `4.37 ms` *(server: `0.86 ms`)* |
| 2 | `16.36 ms` *(server: `3.87 ms`)* | `11.12 ms` *(server: `0.48 ms`)* |
| 3 | `4.08 ms` *(server: `1.62 ms`)* | `7.33 ms` *(server: `0.61 ms`)* |
| **Average** | **`19.00 ms`** *(server: `10.89 ms`)* | **`7.61 ms`** *(server: `0.65 ms`)* |

**Interpretation:** Cache `HIT` responses are roughly **2.5× faster end-to-end** (and **16× faster inside Express**) than `MISS` responses because serving serialized hub documents from RAM via `node-cache` eliminates MongoDB query execution, socket round-trips, and Mongoose/BSON overhead.

---

## Event-Driven Notification Evidence (Task 5c)

Console output during `POST /api/v1/parcels` demonstrating that `requestLogger` records the `201` response in `16.34 ms` **before** the asynchronous 2-second `[NOTIFY] done` log:

```text
[NOTIFY] start | 2026-12-08T08:42:20.831Z | Preparing SMS for yashvi@swiftparcel.in | Tracking: SP3408272695 -> Jaipur
[POST] [/api/v1/parcels] [201] [16.34 ms]
[NOTIFY] done  | 2026-12-08T08:42:22.845Z | SMS dispatched to yashvi@swiftparcel.in | Tracking: SP3408272695
```

---

## Scaling Analysis (Task 5d)

If SwiftParcel runs 3 backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent across instances—an agent hitting Instance A to toggle a hub invalidates only Instance A's cache, leaving Instances B and C serving stale hub data until their 60s TTL expires—and the in-process `EventEmitter` only notifies listeners within the instance that handled `POST /parcels`, with pending 2-second notifications lost if that process restarts. To preserve stateless service design where any instance can serve any request identically, replace `node-cache` with a shared distributed cache like **Redis** (centralizing both reads and `DEL` invalidations), and replace the in-process `EventEmitter` with a durable message broker / queue such as **BullMQ (Redis)** or **RabbitMQ** processed by decoupled worker consumers.
