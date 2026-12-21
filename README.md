# CareSync Client

Frontend for **CareSync** — a telehealth and specialist care booking platform built with Next.js (App Router), React, TypeScript, Tailwind CSS v4 and TanStack Query.

> This README is expanded as milestones are completed.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file and adjust values if needed:

   ```bash
   copy .env.example .env.local
   ```

3. Make sure the backend is running on `http://localhost:5000` (see `../caresync-server`).

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check without emitting files |

## Architecture Notes

- **Same-origin API proxy:** `next.config.ts` rewrites `/api/*` to `API_PROXY_TARGET` (the Express server). The browser only ever calls `/api/...` on its own origin, so the HttpOnly auth cookie is first-party and no CORS setup is needed in the browser.
- **Security headers & CSP:** `proxy.ts` (the Next.js 16 replacement for middleware) generates a per-request CSP nonce, forwards it on request headers so Next.js can attach it to its scripts, and sets the CSP and other security headers on the response. Because every page uses a fresh nonce, pages are rendered dynamically. `'unsafe-eval'` is only included in development.
- **Design system:** Tailwind CSS v4 with CSS variable tokens in `app/globals.css` and small hand-written components in `components/ui/` (no component library).
- **Providers:** `components/providers.tsx` wires up `next-themes` (light/dark), React Query and Sonner toasts.

## Project Structure

```
app/            App Router pages, layout and global styles
components/     Shared UI primitives and layout (navbar, footer)
components/ui/  Button, Card, Badge, form fields, Skeleton, EmptyState
lib/            API fetch wrapper, navigation config, class-name helper
types/          Shared API types
proxy.ts        Security headers and nonce-based CSP
next.config.ts  /api rewrite proxy and Tailwind CSS loader
```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `API_PROXY_TARGET` | No (defaults to `http://localhost:5000`) | Backend origin used by the `/api` rewrite. Server-side only. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google login | Google OAuth Web Client ID. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public URL of the frontend. |
