# PulseTasks Frontend

A Vue 3 + TypeScript frontend application for the `vibe-rust` REST API.

This project is designed as a **high-quality starting point** for future improvements and frontend practice: clear architecture, typed API layer, Pinia state management, e2e tests, and a ready-to-use UX foundation.

## Project Goals

- Provide a production-like SPA template for a real backend
- Practice auth flows (JWT + refresh)
- Practice server-side tables: filters, sorting, pagination
- Build a platform for team learning and feature development

## Backend and Environment

- Backend API (prod): `https://rust-app.tpfxd7.easypanel.host`
- Base API prefix: `/api/v1`
- Backend response format:
  - success: `{ success: true, data, meta? }`
  - error: `{ success: false, error: { code, message } }`

## Implemented Features

- Auth:
  - register
  - login
  - logout
  - automatic access-token refresh on `401`
- Profile:
  - view profile
  - update name
  - change password
- Tasks:
  - task list table
  - create/edit/delete
  - server-side filters (`status`, `priority`, `search`)
  - server-side sorting (`sort_by`, `sort_order`)
  - server-side pagination (`page`, `limit`)
  - URL query-state sync
- UX:
  - protected routes
  - shared app layout
  - current user role visible in UI
  - responsive UI
- Quality:
  - strict-ish TypeScript setup
  - lint + format
  - Playwright smoke/critical e2e tests

## Tech Stack

- Vue 3
- TypeScript
- Vue Router
- Pinia
- Vite
- Playwright
- ESLint + Oxlint + Prettier

## Project Architecture

```text
src/
  api/           # HTTP client and API modules (auth, user, tasks)
  assets/        # global styles
  components/
    base/        # base UI components
    common/      # shared utility UI components
  constants/     # constants (storage keys, status/priority)
  layouts/       # page layouts
  pages/         # route pages
  router/        # routing and route guards
  stores/        # Pinia stores (auth, tasks)
  types/         # DTOs/contracts
  utils/         # utilities (validation)
```

## Authentication Flow

1. `login/register` return `access_token` and `refresh_token`
2. Tokens are stored in `localStorage`
3. Every protected request sends `Authorization: Bearer <access_token>`
4. On `401`, the client calls `POST /auth/refresh`
5. If refresh succeeds, the original request is retried
6. If refresh fails, session is cleared and user is redirected to `/login`

## Quick Start

### 1. Requirements

- Node.js: `^20.19.0 || >=22.12.0`
- npm

### 2. Install

```bash
npm install
```

### 3. Configure environment variables

Create `.env` from `.env.example`:

```bash
cp .env.example .env
```

`.env.example`:

```bash
VITE_API_BASE_URL=https://rust-app.tpfxd7.easypanel.host
```

### 4. Start dev server

```bash
npm run dev
```

### 5. Build

```bash
npm run build
npm run preview
```

## Scripts

- `npm run dev` - start Vite dev server
- `npm run build` - type-check + production build
- `npm run preview` - preview production build
- `npm run type-check` - type checking (`vue-tsc`)
- `npm run lint` - run Oxlint + ESLint
- `npm run format` - format `src/` with Prettier
- `npm run test:e2e` - run Playwright e2e tests

## Testing

### E2E

```bash
# required on first run
npx playwright install chromium

npm run test:e2e -- --project=chromium
```

Covered scenarios:

- smoke: register and login
- critical: CRUD + filters/sorting/pagination
- critical: refresh flow on `401`

## Backend Notes

As of **March 12, 2026**, unstable behavior was observed on the production backend for `PATCH/DELETE /tasks/{id}` (possible `404` with empty response body). The frontend handles this as a user-facing error, and e2e tests account for both valid outcomes (success/backend error).

## Team Development Workflow

Recommended cycle:

1. Create a feature branch
2. Implement changes + update/add tests
3. Run:
   - `npm run type-check`
   - `npm run lint`
   - `npm run test:e2e -- --project=chromium`
4. Open PR with:
   - what changed
   - how it was verified
   - risks/known limitations

## Frontend Practice Roadmap

### Level 1 (Basic)

- Add skeleton loaders instead of spinner-only states
- Improve client-side form validation
- Extract date formatting into shared utils + add unit tests

### Level 2 (Intermediate)

- Add optimistic updates for tasks
- Split `TasksPage` into composables (`useTaskFilters`, `useTaskModal`)
- Add solid unit tests for stores/API layer

### Level 3 (Advanced)

- Add i18n (RU/EN)
- Add dark theme with design tokens
- Implement offline-first caching for task list
- Add observability (Sentry/client error logging)

## FAQ

### Why `fetch` and not axios?

To keep dependency footprint small and maintain full control over refresh/retry logic in one place.

### Where do I change available task statuses and priorities?

In `src/constants/task-options.ts`.

### Where do I change token storage keys?

In `src/constants/storage.ts`.

---

If you use this project as a training template, keep architecture decisions documented in this README and keep the Roadmap section up to date.
