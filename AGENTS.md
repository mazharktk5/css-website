# AGENTS.md — Computing Students Society (CSS UOP) Website

Read this file at the start of every session before exploring or modifying code. It documents the architecture, backend, frontend, conventions, and working rules for `css-website/`.

---

## 1. Project Purpose & Problem Solved

**CSS Website (`cssuop.org`)** is the official web platform for the **Computing Students Society (CSS)** at the **Department of Computer Science, University of Peshawar (UOP)**.

- **Problem it solves:** Replaces scattered Google Forms, manual certificate distribution, and static social posts with a unified portal for students and society admins:
  - **Public showcase:** Society overview, leadership/team roster, upcoming events ("Coming Soon"), past events archive, academic-session photo gallery, alumni, and contact form.
  - **Built-in event registration (`/register`):** Replaces external Google Forms with a native, honeypot-protected registration form (with University/Department/Program/Semester 1–8 dropdowns + per-event tagging) and a live admin registration table + CSV export.
  - **Self-service certificate portal (`/certificates`):** Students look up and download PNG certificates by email, rendered client-side on HTML5 `<canvas>` across three formats: standard session certificates, Kahoot winner certificates (1st/2nd/3rd), and custom collaboration/event templates.
  - **Admin CMS (`/admin/*`):** JWT-authenticated dashboard for managing events (upcoming & past), announcements/popups, registrations, gallery items, team members, and certificate batches/templates.

---

## 2. Tech Stack

- **Framework:** Next.js `^16.1.6` (App Router, `output: 'standalone'`, Turbopack in dev)
- **UI:** React `19.0.0`, Tailwind CSS `^4` (`@tailwindcss/postcss`), `framer-motion` `^12.23.12`, `lucide-react`, `react-icons`, `@fortawesome/fontawesome-free`
- **Database:** MongoDB via Mongoose `^8.9.5` (`src/lib/mongodb.js` with `global.mongoose` connection cache)
- **Auth:** Custom Admin JWT (`jsonwebtoken` + `bcryptjs`), stored in `localStorage` (`admin_token`), verified via `Authorization: Bearer <token>` using `verifyAuth()` in `src/lib/auth.js`
- **Media Storage:** Cloudinary (`cloudinary` `^2.9.0`, configured in `src/lib/cloudinary.js`, uploaded via `/api/upload` and `/api/poster-downloads`)
- **Email:** `@emailjs/browser` on `/contact`
- **Analytics & Deployment:** `@vercel/analytics`, Docker (`Dockerfile` + `docker-compose.yaml` on port `3000`)

---

## 3. Directory & Architecture Map

All app source lives under `css-website/src/` (`@/*` alias maps to `./src/*` in `jsconfig.json`).

| Path | Responsibility |
|------|----------------|
| `src/app/` | Next.js App Router pages, `layout.js`, `ClientLayout.js` (hides `Navbar`/`Footer` on `/admin/*`), `globals.css`, `robots.js`, `sitemap.js` |
| `src/app/api/` | RESTful Route Handlers (`GET`, `POST`, `PUT`, `DELETE`) backed by Mongoose |
| `src/models/` | 11 Mongoose schemas (see Section 4) |
| `src/lib/` | `mongodb.js` (cached DB connect), `auth.js` (`verifyAuth`, `unauthorized`), `cloudinary.js`, `chapters.js` (academic session grouping: Aug–Jul) |
| `src/components/` | `Navbar.jsx`, `Footer.jsx`, `FadeIn.jsx`, plus domain folders: `Home/`, `About/`, `Admin/`, `Certificates/`, `Gallery/` |
| `src/data/` | Static/seed JSON & JS data (`developers.js`, `events.json`, `gallery.json`, `team.json`) |
| `public/images/` | Local static assets (`logo/`, `team/`, `events/`, `gallery/`, `certificates/`, `signature/`, `founders/`, `developers/`) |

---

## 4. Backend: Database Models & API Routes

### Mongoose Models (`src/models/`)

1. **`Admin`** — `email` (unique), `password` (bcrypt hash).
2. **`Event`** — `title`, `status` (`"past" | "upcoming"`, default `"past"`), `date` (String `YYYY-MM-DD`, optional for upcoming), `time`, `location`, `image`, `description`, `tags[]`, `category`, `participants`, `registration: { enabled, mode ("builtin" | "external"), externalLink, deadline, showPopup }`. Single source of truth for upcoming events, registration links, and home popups.
3. **`Announcement`** — `title`, `description`, `googleFormLink` (optional), `linkedEvent` (ref `Event`), `expiryDate`. *Note: clears `mongoose.models.Announcement` in dev for hot-reload.*
4. **`Registration`** — `event: { id (ref Event, nullable), title }`, `name`, `email`, `program`, `semester` (`1`–`8`), `university`, `department`. Unique compound index `{ "event.id": 1, email: 1 }`.
5. **`GalleryItem`** — `eventName`, `category`, `image`, `date`, `description`. Grouped by academic session (Aug–Jul) via `src/lib/chapters.js`.
6. **`TeamMember`** — `name`, `role`, `subRole`, `image`, `section` (`"executive" | "core" | "clubs" | "programs"`), `order`, `description`, `linkedin`, `instagram`, `github`.
7. **`CertificateRecord`** — `fullName`, `email`, `eventName`, `description`, `leftSignatureName`, `rightSignatureName`, `rightSignatureRole`, `leadSignatureUrl`, `presidentSignatureUrl`, `templateKey`, `templateSnapshot` (frozen copy of template layout), `type` (`"session" | "kahoot" | "custom"`), `position` (`1|2|3`), `sessionDate`, `issueDate`. Unique compound index `{ email: 1, eventName: 1, type: 1 }`.
8. **`CertificateTemplate`** — `key` (unique, lowercase), `name`, `backgroundUrl` (required), `enabled`, `layout` (`name`, `description`, `signatures[]`, `roleLabel` using fractional `0–1` coordinates).
9. **`Video`** — `title`, `youtubeUrl`, `videoId`, `thumbnail`.
10. **`PosterDownload`** — `name`, `role`, `template`, `posterUrl`.

### API Routes (`src/app/api/`)

| Endpoint | Methods | Auth | Purpose |
|----------|---------|------|---------|
| `/api/auth/login` | `POST` | Public | Validates admin email/password, returns 1-day JWT |
| `/api/auth/verify` | `GET` | Bearer JWT | Verifies token and `role === 'admin'` |
| `/api/events` & `/api/events/[id]` | `GET`, `POST`, `PUT`, `DELETE` | `GET` public; mutations require JWT | Event CRUD |
| `/api/announcements` & `/api/announcements/[id]` | `GET`, `POST`, `PUT`, `DELETE` | `GET` public (`?active=true`); mutations require JWT | Popup announcements CRUD |
| `/api/register` | `POST` | Public | Built-in event registration with honeypot (`website` field) & duplicate `409` handling |
| `/api/registrations` & `/api/registrations/[id]` | `GET`, `DELETE` | Bearer JWT | Search (`?q=`), filter (`?event=`), and delete registrations |
| `/api/certificates` | `GET`, `POST`, `PUT`, `DELETE` | `GET ?email=` public; batches/mutations require JWT | Public lookup by email; admin batch aggregation, CSV/bulk upsert, edit, delete |
| `/api/certificate-templates` & `/api/certificate-templates/[id]` | `GET`, `POST`, `PUT`, `DELETE` | Bearer JWT | Custom certificate template CRUD |
| `/api/gallery` & `/api/gallery/[id]` | `GET`, `POST`, `PUT`, `DELETE` | `GET` public; mutations require JWT | Gallery items CRUD |
| `/api/team` & `/api/team/[id]` | `GET`, `POST`, `PUT`, `DELETE` | `GET` public; mutations require JWT | Team roster CRUD |
| `/api/videos` | `GET`, `POST`, `PUT`, `DELETE` | `GET` public; mutations require JWT | YouTube videos CRUD |
| `/api/poster-downloads` | `GET`, `POST` | `GET` count public / list JWT; `POST` public | Independence Day poster tracking + Cloudinary upload |
| `/api/upload` | `POST` | Bearer JWT | Uploads `FormData` file to Cloudinary (`css-society` folder) |
| `/api/seed` | `POST` | Public (env-guarded admin) | Seeds initial admin (`ADMIN_EMAIL`, `ADMIN_SEED_PASSWORD`), events, gallery, team |
| `/api/fix-cert-index` / `/api/fix-videos` | `POST` / `GET` | JWT / Public | One-off DB migration helpers |

---

## 5. Frontend Pages & Key Features

### Public Routes
- `/` (`src/app/page.js`) — Dynamic-imported `Hero`, `AboutPreview`, `EventsPreview` (shows Upcoming Events "Coming Soon" glance when present + Recent Activities), `GalleryPreview`, `DevelopersPreview`, and `PopupWrapper` (`RegistrationPopup`). *Note: `AggregateCalcWrapper` is currently commented out/disabled.*
- `/about` — Society history, mission/vision, story, and 4-section team roster (`executive`, `core`, `clubs`, `programs`).
- `/events` & `/events/[id]` — Shows **Upcoming Events** ("Coming Soon", dates optional) at the top when present, followed by the **Past Events Archive** grouped by academic chapter.
- `/register` — Built-in registration form (`?event=<id>` optional). Includes University, Department, Program, Semester (`1`–`8`) dropdowns with `"Other"` text fallback, honeypot field, and WhatsApp channel link on success.
- `/gallery` — Photo gallery grouped into academic chapters (`Aug–Jul` via `src/lib/chapters.js`), category/event filters, featured carousel, and `ImageLightbox`.
- `/certificates` — Email lookup rendering downloadable PNG certificates via `CertificateCanvas`, `KahootCertificateCanvas`, or `CustomCertificateCanvas`.
- `/alumni`, `/contact` (EmailJS), `/aggregate-calculator`, `/independence-day` (poster generator; admin `/admin/posters` nav item is currently commented out).

### Admin Routes (`/admin/*`)
Wrapped in `AdminLayout.jsx` (checks `localStorage.admin_token` against `/api/auth/verify`, hides public `Navbar`/`Footer`):
- `/admin/login` — Email/password login form.
- `/admin` — Dashboard stats (Events, Gallery, Team, Poster Downloads).
- `/admin/events` (unified event + registration + popup setup, 1-click Mark Completed & View Registrations), `/admin/registrations` (searchable registrations table + custom dark event dropdown + CSV export), `/admin/gallery`, `/admin/team`, `/admin/certificates` (Session CSV import, Kahoot 1st/2nd/3rd, Custom templates via `TemplateManager` & `TemplateDragEditor`).

---

## 6. Environment Variables

Defined in `.env` / `.env.local` (never commit real secrets):
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Secret for signing/verifying admin JWTs
- `NEXTAUTH_URL`, `PORT`
- `ADMIN_EMAIL`, `ADMIN_SEED_PASSWORD` — Used by `/api/seed`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

---

## 7. Critical Gotchas & Working Rules

### Project-Specific Gotchas
1. **Mongoose Strict Mode & Hot-Reload:** Mongoose silently strips fields not declared in the schema (e.g., `backgroundUrl` or `layout.roleLabel` in `CertificateTemplate`). Always declare new fields in the schema, and keep the `if (process.env.NODE_ENV === 'development') delete mongoose.models.<Name>;` pattern when editing schemas.
2. **Certificate Snapshot Freeze:** Custom certificates store a `templateSnapshot` on `CertificateRecord` at issuance/re-import time so editing or deleting a template never alters already-issued certificates.
3. **Registration Popup Behavior:** `RegistrationPopup` reads active upcoming events from `/api/events` (`registration.enabled && registration.showPopup` and before `deadline`), falling back to legacy `/api/announcements?active=true` only if no event popup is active.
4. **Disabled Features (Do Not Re-enable Unprompted):** `AggregateCalcWrapper` on `/` and `Posters` nav link in `AdminLayout.jsx` are intentionally commented out.
5. **UTC Dates for Chapters:** `src/lib/chapters.js` reads UTC calendar parts (`getUTCFullYear`, `getUTCMonth`) so timezone shifts don't move August items into the previous academic session.

### General Agent Rules
1. **Strict Workspace Containment:** Work strictly inside `/home/qazi-farhan-ahmad/Desktop/cssuop`. Never create/delete files or run destructive DB commands without explicit user approval.
2. **Git Discipline:** Always create clean, atomic local `git commit`s after each completed change/milestone to maintain a step-by-step contribution history; **never** run `git push` or modify remote repositories without explicit user instruction.
3. **Secrets:** Never read, print, or commit real credentials/keys from `.env` or `.env.local`.
4. **Verification:** Before finishing code changes in `css-website/`, run:
   ```bash
   cd /home/qazi-farhan-ahmad/Desktop/cssuop/css-website && npm run lint && npm run build
   ```
5. **Communication Style:** Be concise, direct, and technical—lead with clear summaries, file links, and actionable next steps.
