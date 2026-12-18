# BMF HUB

Self-hosted team chat, private workspace, finance suite, and multi-brand template emailer PWA built for **Bharat Mahotsav Festivals LLP**, **Bharat Connect**, and **Airwalks**.

---

## Features

### 1. Real-Time Team Chat & Communities
- **Instant Messaging (Socket.IO)**: Real-time messages, online presence, typing & voice-recording indicators, and delivered/read receipts (`✓` / `✓✓`).
- **Rich Message Actions**: Reply quotes, message editing (15-minute window), delete for me / everyone, pin messages, star messages, emoji reactions, message forwarding, and full-text search across chats.
- **Media, Files & Collaboration**: Drag-and-drop uploads for images (with lightbox viewer), videos, PDFs (inline viewer), documents, voice notes (`MediaRecorder`), single/multi-choice polls, `@mention` autocomplete, and link preview cards.
- **Organized Workspace Structure**:
  - **Top Groups**: `Finance Team` (finance-only), `Website Team`, `General Announcement` (admin/manager broadcast), `HR Section` (HR-only).
  - **Project Communities**: **Bharat Connect**, **Bharat Mahotsav**, and **Airwalks** — each with `Finance`, `Announcements`, `Content & Social Media`, and `Website` sub-groups, plus 1-on-1 Direct Messages.

### 2. My Space (Private Per-User Workspace)
Strictly private to each logged-in user (scoped by `user_id` in SQLite) and accessible from both the chat list and navigation rail:
- **To Do List**: Personal checklist with priorities (`High`, `Normal`, `Low`), optional due dates with overdue alerts, inline editing, and `Open` / `Completed` / `All` filters.
- **Notes**: Private notes with search, pinning to top, copying, editing, and deletion.
- **Tasks Assigned**: Automatically extracts and syncs all tasks assigned to the logged-in user across all groups, communities, and DMs they belong to — with status cycling (`To Do` → `In Progress` → `Done`), filtering, and **Open chat** jump links.

### 3. Finance Team Tools *(Admin & Finance Department Only)*
Integrated directly beneath **Finance Team** in the sidebar and inside finance group chats:
- **🧾 Invoice Generator**: Bharat Mahotsav Festivals LLP Tax Invoice Generator supporting `IGST`, `CGST + SGST`, `GST`, and `No Tax` modes, exclusive/inclusive tax calculation, advance payment deduction, live A4 preview, Print / PDF export, and local invoice history with JSON export/import.
- **📊 Expense Tracker**: Cash Flow & GST Ledger styled in the Invoice theme with Bharat Mahotsav Festivals LLP branding — tracks `Inflow` / `Outflow`, `Paid` / `Pending` KPIs, monthly FY reports and charts, category breakdowns, **Export to Excel** (`.xlsx`), **Download CSV** (UTF-8 BOM), Excel/CSV/JSON import, and JSON backup.

### 4. Multi-Brand Template Emailer
Integrated into **Bharat Connect**, **Bharat Mahotsav**, and **Airwalks** communities and group chats:
- **Brand Configurations**:
  - **Bharat Connect**: `info@bharatconnect.live` · `www.bharatconnect.live` · `+91 92174 00624`
  - **Bharat Mahotsav**: `cr@bharatmahotsav.net` · `www.bharatmahotsavfestivals.com`
  - **Airwalks**: `cr@bharatmahotsav.net` · `www.airwalks.in`
- **Live Branded HTML Templates**: Typing content updates the Desktop/Mobile live preview automatically, with self-hosted header/footer banners embedded inline via Nodemailer CID when sent.
- **Auto-Hyperlinked Content**: Header/footer banners, headings, copyright lines, and any URLs (`https://...`, `www....`), emails, or international phone numbers written in the body, highlight box, or signature are automatically converted into clickable hyperlinks.
- **Sending & Export**: Send via SMTP (`nodemailer`), **Copy HTML**, **Download `.eml`**, view **Sent** logs with one-click **Reuse**, and configure per-sender SMTP credentials via **Setup SMTP** (pre-configured for Gmail / Google Workspace App Passwords, plus Zoho, Hostinger, and Microsoft 365 presets).

### 5. PWA, Themes & Access Control
- **Progressive Web App**: Installable on mobile & desktop (`manifest.webmanifest` + service worker `sw.js`) with light/dark theme toggle, desktop notifications, and notification sounds.
- **Roles & Permissions**:
  - **Admin**: Full access, add team members, create/delete communities and groups, configure SMTP.
  - **Manager**: Add/rename groups, post in announcement channels, configure SMTP.
  - **Member**: Chat, upload files, manage tasks, use personal **My Space**, and compose emails.
  - **Department Gating**: `HR Section` is visible to admins and `dept: "hr"`; `Finance Team`, **Invoice Generator**, and **Expense Tracker** are visible to admins and `dept: "finance"`.

---

## Quick Start (Node 18+)

```bash
npm run install:all
npm run build        # builds the React PWA into client/dist
npm start            # starts server on http://localhost:4000
```

- **Default login**: `admin@office.local` / `admin123` *(change the password after signing in, and set `JWT_SECRET` in production)*.
- **Development mode**: run `npm run dev:server` and `npm run dev:client` (`http://localhost:5173`).

---

## Configuration & Data

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP / Socket.IO server port | `4000` |
| `JWT_SECRET` | Secret for JWT auth tokens | `change-this-secret` |
| `DB_PATH` | SQLite database file path | `server/office.db` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional env-based SMTP fallback (can also be configured in-app via **Setup SMTP**) | `smtp.gmail.com` / `465` |

- Uploaded attachments are stored in `server/uploads/` and application data in `server/office.db` — back up both regularly.
- To serve as an installable mobile PWA over HTTPS, place Caddy, nginx, or a Cloudflare Tunnel in front of port `4000`.
