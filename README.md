# CareSync — Client

Frontend for **CareSync**, a next-generation telehealth and specialist care booking platform for Bangladesh. Patients find verified specialists, inspect available consultation slots, get initial guidance from an AI Health Assistant, book in-person or online consultations and pay through SSLCommerz Sandbox. Doctors/clinics manage their profile, schedule and patient queue, and admins verify doctors and oversee users, payments and analytics.

- **Live site:** https://caresync-client-mu.vercel.app
- **Server repository:** `caresync-server` (Express + MongoDB REST API)
- **Framework:** Next.js 16.5.3 (App Router), React 19, TypeScript, Tailwind CSS v4, TanStack Query, Sonner

## Demo Accounts

**Public demo credentials are not currently available for the live site.** Accounts on the live database use private passwords that are not published in this repository, including the admin and compliance-admin accounts. The `@1234` demo passwords shown in earlier revisions do not work in production.

`npm run seed` creates demo accounts for a **local database only**, using passwords supplied through server environment variables. Do not run it against the live/production database: the seed updates existing accounts and doctor profiles, which would overwrite existing passwords and data.

- **Live site:** sign in with your own private credentials for the role you need (patient, operator or admin).
- **Local development:** after seeding a local-only database, use the account emails and passwords configured in your local server environment (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, `SEED_PATIENT_EMAIL` / `SEED_PATIENT_PASSWORD`, `SEED_OPERATOR_EMAIL` / `SEED_OPERATOR_PASSWORD`).

## Key Features

### Public pages

- **Home (`/`)** — animated hero with doctor/specialty search, featured verified specialists from the database, browse-by-department cards, 4-step "How CareSync works" workflow, trust metrics, patient feedback slider and CTA to the AI assistant.
- **Find Specialists (`/specialists`)** — searchable catalog of approved doctors with URL-synced filters (search text, department, city, fee range, sort) and pagination. Each card shows qualifications, experience, chamber location, fee, rating, verified badge and booking links.
- **Doctor profile (`/specialists/[id]`)** — full credentials, chamber details, rating summary and booking panel with available slots (in-person/online), symptom description and a time-limited payment hold that continues to SSLCommerz checkout.
- **Clinics & Departments (`/clinics`)** — departments and clinics grouped from approved doctors with city filters.
- **How It Works (`/how-it-works`)**, **About (`/about`)** and **Contact (`/contact`)** — workflow explanation, mission and clinical advisory team, contact form with support ticket reference, support hotlines, emergency numbers and an embedded map.
- **AI Health Assistant (`/ai-assistant`)** — public chat page with an always-visible safety disclaimer, suggested prompt chips, multi-turn conversation, urgency badges, emergency 999 banner, red-flag lists, and suggested departments/specialists that link directly into the catalog and booking pages.

### Authentication & account

- Login, registration (Patient or Doctor/Operator) with the assignment password rule and optional Google Sign-In.
- Session handled with HttpOnly cookies through the same-origin `/api` proxy; the CSRF token is stored in `sessionStorage` and attached to mutations.
- Account menu with avatar, name, role badge, dashboard shortcut (role-specific), profile settings and logout with toast.
- Profile settings (`/profile`) with personal details, phone, bio and avatar upload (ImgBB via the API), light/dark theme toggle persisted by `next-themes`.
- Role-guarded dashboard routes that survive full page reloads.

### Patient dashboard (`/dashboard/patient`)

- Appointments list (upcoming and past) with status badges, cancel pending appointment (inline confirmation, no browser `confirm()`), and "Pay now" for unpaid bookings.
- Payment history with status badges, receipt downloads and payment result page (`/payment/result`) for SSLCommerz success/fail/cancel redirects.
- Consultation records on completed visits: clinical notes, prescription summary and "Download notes (PDF)".

### Operator dashboard (`/dashboard/operator`)

- **Profile setup (`#profile`)** — submit or edit doctor profile: department, specialization, qualifications, experience, license number and document upload, chamber details and consultation fee. Shows verification status banners (pending / rejected with admin note / approved); approved edits keep approved status.
- **Analytics (`#analytics`)** — total appointments, confirmed/completed counts, paid revenue, monthly appointment volume and average patient rating, with accent prompts to complete the profile when missing.
- **Schedule (`#schedule`)** — create, edit and delete consultation slots (date, start/end time, fee, in-person/online) with pagination and inline delete confirmation; requires an approved profile.
- **Patient queue (`#queue`)** — view patients for scheduled slots, read symptom logs, mark attendance (`present` / `no-show`), start and complete consultations (clinical notes required), write a digital prescription and download the consultation notes PDF.

### Admin dashboard (`/dashboard/admin`)

- **Platform overview (`#analytics`)** — total platform revenue, users, active appointments and top specialties; monthly revenue table with links to the matching specialty.
- **Doctor verification (`#verification`)** — status tabs (All / Pending review / Approved / Rejected / Incomplete), debounced search, license document links, approve, inline reject with a required note, verification badge toggle for approved doctors, and doctor account suspend/reactivate (with reason) that hides their listing from the public catalog.
- **User management (`#users`)** — search, role and status filters, pagination; promote/demote with inline confirm panels (admin and self accounts protected, operators with doctor profiles cannot be demoted), suspend with reason and reactivate.
- **Transaction audit (`#audit`)** — payment records with status/search filters and pagination, audited inline detail view, receipt download for paid transactions, plus the recent oversight audit trail.

### Design & UX standards

- Consistent card-based visual hierarchy, balanced whitespace and theme tokens with full light/dark support.
- Realistic medical content throughout — no lorem ipsum.
- No browser `alert()`, `confirm()` or `prompt()`: destructive actions use inline confirmation panels and feedback uses Sonner toasts.
- Accessible forms (labels, error messages, `aria-invalid`), keyboard-friendly chat composer and semantic landmarks.
- Loading skeletons, friendly empty states, inline error alerts with retry, and graceful handling of stale/forbidden states.

## Tech Stack

- Next.js 16.5.3 (App Router, Turbopack) with React 19 and TypeScript
- Tailwind CSS v4 with CSS variable design tokens
- TanStack Query v5 for server state
- Sonner for toasts, `next-themes` for light/dark mode
- Lucide React icons
- Hand-written UI primitives (`components/ui/`) — no heavy component library

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the backend API (`../caresync-server`) on `http://localhost:5000`. For local development only, you may seed a local database with `npm run seed` (see the server README for the required `.env` values). Never run the seed against the live/production database.

3. Copy the example environment file if you need to change defaults:

   ```bash
   copy .env.example .env.local
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. The default `API_PROXY_TARGET=http://localhost:5000` forwards `/api/*` to the local Express server.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `API_PROXY_TARGET` | No (default `http://localhost:5000`) | Backend origin used by the Next.js `/api` rewrite. Server-side only; changing it requires a restart/rebuild. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google login | Google OAuth Web Client ID (must match `GOOGLE_CLIENT_ID` on the server). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public URL of the frontend (for example `https://caresync-client-mu.vercel.app`). |

No secrets belong in client-side variables (anything prefixed `NEXT_PUBLIC_` is visible in the browser). The Gemini API key, database URL, JWT secret and payment credentials live only on the server.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check without emitting files |

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing page (hero, featured doctors, departments, how it works, trust, feedback, CTA) |
| `/specialists`, `/specialists/[id]` | Doctor catalog and bookable doctor profile |
| `/clinics` | Clinics and departments directory |
| `/how-it-works`, `/about`, `/contact` | Informational and support pages |
| `/ai-assistant` | AI Health Assistant chat (public) |
| `/login`, `/register` | Authentication |
| `/profile` | Account and profile settings (signed-in) |
| `/dashboard` | Redirects to the role-specific dashboard |
| `/dashboard/patient` | Patient appointments and payments |
| `/dashboard/operator` | Operator profile, analytics, slots and patient queue |
| `/dashboard/admin` | Admin overview, verification, users and transaction audit |
| `/payment/result` | SSLCommerz payment result handling page |

## Architecture Notes

- **Same-origin API proxy:** `next.config.ts` rewrites `/api/*` to `API_PROXY_TARGET`. The browser only calls `/api/...` on its own origin, so the HttpOnly auth cookie is first-party and no browser CORS setup is needed. `lib/api.ts` wraps fetch with the envelope handling, `ApiError` (status, code, field errors), CSRF header injection and a single retry for retryable GET requests.
- **Security headers & CSP:** `proxy.ts` (Next.js 16's replacement for middleware) generates a per-request CSP nonce, forwards it so Next.js can attach it to its scripts, and sets CSP and other security headers. Pages are rendered dynamically because of the nonce; `'unsafe-eval'` is only included in development.
- **Route protection:** `components/auth/require-auth.tsx` guards dashboard and profile pages on the client using the session from `components/auth-provider.tsx`; the server enforces roles and ownership on every API request.
- **Design system:** Tailwind CSS v4 tokens in `app/globals.css`, small hand-written primitives in `components/ui/` (Button, Card, Badge, form fields, Skeleton, EmptyState, ErrorState) and shared components such as `UserAvatar`, `RoleBadge` and pagination.
- **Providers:** `components/providers.tsx` wires up `next-themes`, TanStack Query (30 s stale time, one retry), the auth provider and Sonner toasts.
- **API clients & types:** one small module per resource in `lib/` (`auth-api`, `catalog-api`, `appointments-api`, `payments-api`, `slots-api`, `analytics-api`, `operator-profile-api`, `admin-api`, `ai-api`) with matching types in `types/`.
- **AI chat UX:** messages keep the user/assistant turns for the server (max 12 messages, 8000 characters total, 2000 per message). Failed sends roll back the optimistic user bubble, restore the text to the composer and show an inline alert with Retry. When `/api/ai/status` reports `enabled: false` or `/api/ai/chat` returns `AI_NOT_CONFIGURED`, the composer is replaced by an unavailable notice with "Check again" and "Browse Specialists" links. `Enter` sends, `Shift+Enter` inserts a new line, and IME composition is respected.

## Project Structure

```
app/                App Router pages, layout and global styles
  ai-assistant/     Public AI Health Assistant page
  dashboard/        Role dashboards (patient, operator, admin)
  specialists/      Catalog and doctor profile pages
components/
  ai/               AI assistant chat UI
  auth/             Login/register forms and route guard
  booking/          Booking panel
  catalog/          Doctor cards, profile, filters, rating summary
  dashboard/        Dashboard shells and role-specific sections (admin/, operator/)
  home/             Landing page sections
  layout/           Navbar, user menu, footer
  payments/         Payment history and result components
  profile/          Profile settings form
  ui/               Button, Card, Badge, form fields, Skeleton, EmptyState, ErrorState
content/            Static site content (contact details, advisory team, testimonials)
hooks/              Small client hooks (debounced value, mounted state)
lib/                API clients/fetch wrapper, formatting, auth helpers, navigation, utils
types/              Shared API and domain types
proxy.ts            Security headers and nonce-based CSP
next.config.ts      /api rewrite proxy and Tailwind CSS loader
```

## Deployment (Vercel)

1. Import the `caresync-client` repository into Vercel (framework preset: Next.js; build command `npm run build`; production branch `master`).
2. Set environment variables: `API_PROXY_TARGET` (origin of the existing deployed Express API currently used by the project), `NEXT_PUBLIC_SITE_URL=https://caresync-client-mu.vercel.app` and, if Google login is enabled, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. Changing `API_PROXY_TARGET` requires a rebuild.
3. On the server, add the live origin (`https://caresync-client-mu.vercel.app`) to `CLIENT_ORIGINS` and set `CLIENT_URL` accordingly; set `SERVER_URL` to the public URL of the active Render service so CORS, CSRF and payment callbacks work.
4. Keep using the existing backend currently targeted by `API_PROXY_TARGET`; do not switch to a legacy or unrelated Render service.
5. All routes use the shared App Router shell and the `/api` rewrite, so reloading private routes such as `/dashboard/patient` or `/profile` keeps the session and never 404s.

## License

Private project built for educational purposes.
