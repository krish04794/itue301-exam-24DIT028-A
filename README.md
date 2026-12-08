# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Tech Stack:** React (Vite) + Express.js + MongoDB (Mongoose) · `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`

---

## Folder Structure

```text
.
├── .env.example
├── README.md
├── backend/
│   ├── .env.example
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── package.json
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## MongoDB Setup Steps

1. Ensure MongoDB Community Server is installed and running locally on `mongodb://127.0.0.1:27017` (or provide a MongoDB Atlas URI).
2. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_jwt_secret_here
   ```
3. Seed the initial hubs (including 1 non-operational hub) and demo accounts (`agent@swiftparcel.in` / `Agent@123`, `customer@swiftparcel.in` / `Customer@123`):
   ```bash
   cd backend
   npm run seed
   ```

---

## Run Instructions

### 1. Backend
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API server starts on `http://localhost:5000` (health check: `GET /api/v1/health`).

### 2. Frontend
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```
Then install and start Vite:
```bash
cd frontend
npm install
npm run dev
```

---

## Task 2: Lazy Loading Bundle Size Measurement

Measured using `npm run build` (`vite build`) before and after switching `AgentPanel` to `React.lazy(() => import('./pages/AgentPanel'))` with `<Suspense>`:

| Build Configuration | Main JS Bundle File | Main JS Bundle Size | Lazy Chunk (`AgentPanel`) |
| --- | --- | --- | --- |
| Before Lazy Loading (static import) | `dist/assets/index-ByheSI1J.js` | `186.04 kB` (`59.12 kB` gzip) | None |
| After Lazy Loading (`React.lazy`) | `dist/assets/index-B-MAq5GG.js` | `181.92 kB` (`58.72 kB` gzip) | `dist/assets/AgentPanel-BIeTiRF3.js` (`5.30 kB` / `1.90 kB` gzip) |

---

## Task 3: Richardson Maturity Model Analysis

This API reaches **Level 2** of the Richardson Maturity Model.  
It models distinct domain resources (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) together with semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links in responses.

---

## Task 5(b): In-Memory Cache (`node-cache`) Timing Evidence

Response times recorded for `GET /api/v1/hubs` across 3 cache misses (`X-Cache: MISS`, served from MongoDB) and 3 cache hits (`X-Cache: HIT`, served from `node-cache`):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `5.81 ms` | `2.70 ms` |
| 2 | `4.33 ms` | `2.05 ms` |
| 3 | `4.40 ms` | `3.62 ms` |
| **Average** | **`4.85 ms`** | **`2.79 ms`** |

Cache hits served directly from `node-cache` in RAM averaged **2.79 ms** versus **4.85 ms** for cache misses (~42% faster) by eliminating the MongoDB query and document hydration round-trip on every read.

---

## Task 5(d): Multi-Instance Scaling Analysis

Running 3 backend instances behind a load balancer breaks both `node-cache` and the in-process `EventEmitter` because each instance maintains isolated RAM. An agent's `PATCH /api/v1/hubs/:id` call invalidates the `hubs:all` key only on the single instance that handled it, leaving the other 2 instances serving stale hub data; similarly, `parcelEvents.emit(...)` only triggers listeners inside that same process, preventing separate notification workers from scaling or recovering missed events on crash. To maintain **stateless service design**, replace `node-cache` with a shared distributed cache like **Redis** (so all 3 instances read and invalidate one central cache), and replace the in-process `EventEmitter` with a durable message broker / job queue such as **RabbitMQ, Apache Kafka, or Redis Streams / BullMQ**.
