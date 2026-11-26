# Smart City Issue Reporter

An AI-assisted civic issue reporting and spatial analytics web application built with **Next.js 15**, **React 19**, **Tailwind CSS**, and **Leaflet**, with an optional **Express + PostgreSQL (PostGIS) + Cloudinary** backend.

**Live Demo (Railway):**
- **Citizen Portal:** [https://smartcityissuereporter-main-production.up.railway.app](https://smartcityissuereporter-main-production.up.railway.app)
- **Admin Heatmap Dashboard:** [https://smartcityissuereporter-main-production.up.railway.app/admin](https://smartcityissuereporter-main-production.up.railway.app/admin)

Citizens can report infrastructure problems (potholes, garbage/waste, and other civic issues) with photo uploads, automatic AI categorization, and interactive map location picking. Administrators can monitor problem hotspots through a severity-weighted heatmap dashboard with filtering and status management.

---

## Features

### Citizen Reporting (`/`)
- **AI-Powered Auto-Classification (`Auto (AI)` / `Manual` mode):**
  - Calls `POST /api/classify` which integrates with an optional external ML service (`http://127.0.0.1:5000/classify`), falling back to keyword/filename classification (`utils/ml-classifier.ts`) and client-side image color/saturation analysis (`components/classification-preview.tsx`) when no external ML service is running.
  - Displays live category predictions (`pothole`, `garbage`, `other`) with confidence scores and reasoning before submission.
  - Supports manual override at any time.
- **Interactive Map Picker:** Pick coordinates directly on a Leaflet map or use browser geolocation (`Use my location`).
- **Recent Reports Feed:** Filterable tabs (`All`, `Open`, `Resolved`) showing submitted issues with image previews, coordinates, timestamps, and status badges.
- **Resilient Storage:** Automatically connects to the Express backend (`http://localhost:8080`) when available and seamlessly falls back to `localStorage` (`services/reports-service.ts`) in standalone/demo mode.

### Admin Dashboard (`/admin` & `/admin/login`)
- **Severity-Weighted Heatmap:** Built with `leaflet` and `leaflet.heat` (`components/heatmap-map-enhanced.tsx`), weighting open issues (`0.95`), in-progress (`0.65`), and resolved (`0.20`) with a green-to-red severity gradient.
- **Interactive Markers & Popups:** Color-coded markers with status-based sizing and detailed popups.
- **Real-Time Filtering & Stats:** Filter by category, status, time window (days), and search text, with live summary counts.
- **Admin Authentication:** JWT-based login (`/admin/login`) for updating report statuses (`open`, `in_progress`, `resolved`) and deleting reports.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn/ui, Lucide Icons
- **Maps & Visualization:** Leaflet, React Leaflet, `leaflet.heat`
- **ML / Classification:** Next.js API Route (`/api/classify`), TensorFlow.js (`@tensorflow/tfjs`), keyword & image-analysis fallbacks
- **Optional Backend (`backend/`):** Node.js (ESM), Express, PostgreSQL (`pg` / PostGIS), Cloudinary (`multer` + `cloudinary`), JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`

---

## Project Structure

```text
├── app/
│   ├── page.tsx                  # Home page: report form & recent issues
│   ├── admin/
│   │   ├── page.tsx              # Admin dashboard with severity heatmap
│   │   └── login/page.tsx        # Admin JWT login page
│   └── api/classify/route.ts     # Classification API (ML service + keyword fallback)
├── components/
│   ├── report-form-enhanced.tsx  # Main issue submission form
│   ├── classification-preview.tsx# Live AI classification preview + visual fallback
│   ├── heatmap-map-enhanced.tsx  # Leaflet severity heatmap & markers
│   ├── map-picker.tsx            # Interactive location picker
│   └── issues-list.tsx           # Report list with admin status/delete actions
├── services/
│   ├── reports-api.ts            # Backend API client with localStorage fallback
│   ├── reports-service.ts        # Standalone localStorage store & seed data
│   └── types.ts                  # Shared TypeScript types
├── utils/
│   ├── ml-classifier.ts          # Keyword & Keras classification utilities
│   └── keras-model-loader.ts     # Optional TensorFlow.js model loader
├── backend/                      # Optional Express + PostgreSQL/PostGIS API
│   └── src/
│       ├── server.mjs            # Express app entry point (port 8080)
│       ├── config.mjs            # Environment configuration
│       ├── db.mjs                # PostgreSQL connection pool
│       └── routes/               # /api/auth & /api/reports endpoints
└── scripts/sql/                  # Database schema & SQL setup scripts
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested with Node v23) and **npm**
- *(Optional)* **PostgreSQL** (with PostGIS) and **Cloudinary** account if running the Express backend
- *(Optional)* Python ML classification service on `http://127.0.0.1:5000/classify`

### 1. Run Frontend (Standalone / Demo Mode)

The Next.js app works out of the box without a database using `localStorage` persistence and built-in classification fallbacks:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser:
- **Citizen Portal:** `http://localhost:3000`
- **Admin Heatmap Dashboard:** `http://localhost:3000/admin`

### 2. Run Optional Express Backend (`backend/`)

To persist reports in PostgreSQL and upload images to Cloudinary:

```bash
cd backend
npm install
```

Create `backend/.env` with the required environment variables:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/smart_city
DATABASE_SSL=false
JWT_SECRET=your-secret-key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_PLAIN=your-admin-password
# Optional: Cloudinary for image uploads
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
# Optional: External ML classification service
ML_API_URL=http://127.0.0.1:5000/classify
```

Initialize your database using the SQL scripts in `scripts/sql/`, then start the API server:

```bash
npm run dev
```

The backend listens on `http://localhost:8080` and exposes:
- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/reports`
- `POST /api/reports`
- `PATCH /api/reports/:id/status`
- `DELETE /api/reports/:id`
- `GET /api/reports/heatmap`

---

## Scripts

| Command | Location | Description |
| --- | --- | --- |
| `npm run dev` | root | Start Next.js development server on port 3000 |
| `npm run build` | root | Build production Next.js bundle |
| `npm run start` | root | Start production Next.js server |
| `npm run lint` | root | Run Next.js linter |
| `npm run dev` | `backend/` | Start Express API with `--watch` on port 8080 |
| `npm run start` | `backend/` | Start Express API |
