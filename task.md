# Task Tracker

> Tracking file for the Exa E-Sports implementation. Update the **Status** column as you work.
>
> See [`PLAN.md`](./PLAN.md) for full task descriptions, file paths, and dependency details.

---

## Status Legend

| Mark | Status   | Meaning                                        |
|------|----------|------------------------------------------------|
| ⏳   | pending  | Not started, ready when dependencies are done  |
| 🚧   | working  | Actively in progress by an agent               |
| ✅   | done     | Completed and verified                         |
| ⛔   | blocked  | Waiting on a dependency or external decision   |

> Replace the emoji in the **Status** column to update state. Example: `⏳` → `🚧` when you start, `🚧` → `✅` when done.

---

## Wave 1 — Foundation (no dependencies, all parallel)

| Status | ID   | Task                                              | Depends on |
|--------|------|---------------------------------------------------|------------|
| ✅     | 0.1  | Spring Boot backend scaffold                      | —          |
| ✅     | 0.2  | React + Vite + Tailwind frontend scaffold         | —          |
| ✅     | 0.3  | PostgreSQL schema + Flyway migrations             | —          |
| ✅     | 0.4  | Docker Compose for local dev                      | —          |

---

## Wave 2 — Backend entities & CRUD

| Status | ID   | Task                                              | Depends on     |
|--------|------|---------------------------------------------------|----------------|
| ✅     | 1.1  | JWT auth & Spring Security                        | 0.1            |
| ✅     | 1.2  | Player entity, repo, service, controller          | 0.1, 0.3, 1.1  |
| ✅     | 1.3  | Group entity, repo, service, controller            | 0.3, 1.1, 1.2  |
| ✅     | 1.4  | Tournament entity, service, controller             | 0.3, 1.1       |
| ✅     | 1.5  | Match entity, repo, service, controller            | 0.3, 1.1, 1.2  |
| ✅     | 1.6  | Goal entity, repo, service, controller             | 0.3, 1.5       |
| ✅     | 1.7  | Cloudinary integration for avatars                 | 0.1, 1.2       |

---

## Wave 2/3 — Frontend foundation

| Status | ID   | Task                                              | Depends on |
|--------|------|---------------------------------------------------|------------|
| ✅     | 3.1  | Theme + global styles                             | 0.2        |
| ✅     | 3.2  | Routing + layout + navigation                     | 0.2, 3.1   |
| ✅     | 3.3  | API client + TanStack Query setup                 | 0.2        |
| ✅     | 3.4  | Auth/login page + protected routes                | 3.2, 3.3   |
| ✅     | 3.5  | Reusable UI components                            | 3.1        |

---

## Wave 3 — Backend business logic

| Status | ID   | Task                                              | Depends on           |
|--------|------|---------------------------------------------------|----------------------|
| ✅     | 2.1  | Standings calculation service                     | 1.2, 1.3, 1.5        |
| ✅     | 2.2  | Round-robin fixture generator                      | 1.3, 1.5             |
| ✅     | 2.3  | Knockout bracket generator + advancement           | 1.4, 1.5, 2.1        |
| ✅     | 2.4  | Result submission service (transactional)          | 1.5, 1.6, 2.1, 2.3   |
| ✅     | 2.5  | Statistics aggregation service                     | 1.5, 1.6             |
| ✅     | 2.6  | Dashboard aggregation endpoint                     | 1.4, 1.6, 2.5        |
| ✅     | 2.7  | Integration tests for full tournament flow         | all of Wave 2 + 3    |
| ✅     | 2.8  | Head-to-head logic + edge case tests               | 2.1                  |

---

## Wave 4 — Public pages

| Status | ID   | Task                                              | Depends on          |
|--------|------|---------------------------------------------------|---------------------|
| ✅     | 4.1  | Dashboard page                                    | 3.2, 3.3, 3.5, 2.6  |
| ✅     | 4.2  | Groups & standings page                           | 3.5, 2.1            |
| ✅     | 4.3  | Fixtures page (week/day grouping)                 | 3.5, 1.5            |
| ✅     | 4.4  | Match detail page                                 | 3.5, 1.5            |
| ✅     | 4.5  | Knockout bracket page                             | 3.5, 2.3            |
| ✅     | 4.6  | Top Scorers leaderboard                           | 3.5, 1.6            |
| ✅     | 4.7  | Statistics page                                   | 3.5, 2.5            |
| ✅     | 4.8  | Player profile page                               | 3.5, 1.2            |
| ✅     | 4.9  | Players list page                                 | 3.5, 1.2            |

---

## Wave 5 — Admin UI

| Status | ID   | Task                                              | Depends on          |
|--------|------|---------------------------------------------------|---------------------|
| ✅     | 5.1  | Admin layout + Player management                  | 3.3, 3.4, 1.2, 1.7  |
| ✅     | 5.2  | Group management                                  | 3.3, 1.3            |
| ✅     | 5.3  | Fixture management (manual + auto round-robin)    | 3.3, 1.5, 2.2       |
| ✅     | 5.4  | Result entry (score + scorers + MOTM)             | 3.3, 2.4            |
| ✅     | 5.5  | Knockout management                               | 3.3, 2.3            |
| ✅     | 5.6  | Tournament settings + reset                       | 3.3, 1.4            |

---

## Wave 6 — Polish & deploy

| Status | ID   | Task                                              | Depends on            |
|--------|------|---------------------------------------------------|-----------------------|
| ✅     | 6.1  | Framer Motion animations                          | all Wave 4            |
| ✅     | 6.2  | Champion celebration (confetti + trophy)          | 4.1, 4.5, 1.4         |
| ✅     | 6.3  | Mobile responsive pass                            | all Wave 4 + 5        |
| ⏳     | 6.4  | E2E tests (Playwright)                            | all features          |
| ⏳     | 6.5  | Deployment setup                                  | everything            |

---

## Progress Summary

| Wave              | Total | Pending | Working | Done | % Done |
|-------------------|-------|---------|---------|------|--------|
| 1 — Foundation    | 4     | 0       | 0       | 4    | 100%   |
| 2 — Backend CRUD  | 7     | 0       | 0       | 7    | 100%   |
| 2/3 — FE Found.   | 5     | 0       | 0       | 5    | 100%   |
| 3 — BE Logic      | 8     | 0       | 0       | 8    | 100%   |
| 4 — Public Pages  | 9     | 0       | 0       | 9    | 100%   |
| 5 — Admin UI      | 6     | 0       | 0       | 6    | 100%   |
| 6 — Polish/Deploy | 5     | 5       | 0       | 0    | 0%     |
| **Total**         | **44**| **5**   | **0**   | **39**| **89%**|

---

## How to Update

1. **Start a task**: change `⏳` to `🚧` in the Status column.
2. **Finish a task**: change `🚧` to `✅` and bump the Progress Summary counters.
3. **Blocker**: change to `⛔` and add a note in the [Blockers & Notes](#blockers--notes) section.
4. **Keep the table in sync** — the Progress Summary should reflect the emoji counts above it.

---

## Blockers & Notes

Use this section for any blockers, decisions, or context that future agents need to know.

<!-- Example:
- **1.3 blocked**: waiting on 1.2 because PlayerService signature changed; need to coordinate.
- **Decision**: switching from Cloudinary to S3 for avatars (2025-XX-XX).
-->

- **1.2 partial**: `Player` entity, `PlayerRepository`, `PlayerService`, `PlayerMapper`, and DTOs (`PlayerDto`, `PlayerCreateDto`, `PlayerUpdateDto`, `PlayerStatsDto`, `MatchSummaryDto`) are implemented, but **`PlayerController` is missing** — no `GET/POST/PUT/DELETE /api/{public,admin}/players` endpoints yet. The `delete()` path also has a TODO to refuse deletion when the player has completed matches once `MatchRepository` exists (deferrable to 1.5).
- **3.2 minor gaps**: routing, layout, header, footer, and nav with active-link styling are functional, but a few plan items are deferred — no `routes/AppRouter.tsx` + `ProtectedRoute.tsx` split (routes are inline in `App.tsx`), no separate `Header.tsx`/`Footer.tsx`/`MobileNav.tsx` files (inline in `MainLayout.tsx`), mobile menu is a static placeholder row rather than a toggling drawer, and no scroll-to-top on route change. The Admin nav item is intentionally absent (waits on 3.4 auth gating).
- **3.5 partial**: all shadcn/ui primitives installed (`button`, `card`, `dialog`, `dropdown-menu`, `form`, `input`, `label`, `select`, `table`, `tabs`, `toast`/`toaster`, `tooltip`, `badge`, `avatar`, `skeleton`) plus `Brand.tsx` and `ComingSoon.tsx`, but the domain-specific components from the plan (`MatchCard`, `StandingsTable`, `StatusBadge`, `PlayerChip`, `GroupCard`, `StageHeader`, `StatCard`, `SectionTitle`, `Loader`, `EmptyState`, `ErrorState`) are not yet built — those land with the Wave 4 pages that consume them.
- **Package stubs**: `group`, `match`, `goal`, `tournament`, `standings`, `knockout`, `result`, `fixture`, `stats`, `upload` backend packages currently only contain `package-info.java`. Treat as not-started.
