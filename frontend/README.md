# Exa E-Sports — Frontend

React + Vite + TypeScript single-page app for the Exabyting FIFA tournament.
Dark navy theme, Tailwind CSS, shadcn/ui components, TanStack Query for server
state, Framer Motion for animation.

> Scaffold only (task `0.2`). Page implementations land in later waves.

## Stack

| Concern        | Choice                                   |
|----------------|------------------------------------------|
| Framework      | React 19 + Vite                          |
| Language       | TypeScript                               |
| Styling        | Tailwind CSS 3 + shadcn/ui               |
| Server state   | @tanstack/react-query                    |
| Routing        | react-router-dom                         |
| HTTP           | axios                                    |
| Forms          | react-hook-form + zod                    |
| Animation      | framer-motion, canvas-confetti           |
| Charts         | recharts                                 |
| Icons          | lucide-react                             |
| Fonts          | @fontsource {rajdhani, oswald, inter}    |

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#   -> edit VITE_API_URL to point at the backend

# 3. Start the dev server (http://localhost:5173)
npm run dev
```

## Scripts

| Command           | Purpose                                       |
|-------------------|-----------------------------------------------|
| `npm run dev`     | Vite dev server with HMR                      |
| `npm run build`   | `tsc -b` then `vite build` — type-check + bundle |
| `npm run preview` | Preview the production build locally          |
| `npm run lint`    | oxlint                                        |

## Project layout

```
frontend/
├── public/                     # static assets
├── src/
│   ├── components/
│   │   ├── layout/             # MainLayout (header + footer + Outlet)
│   │   ├── ui/                 # shadcn/ui primitives
│   │   └── ComingSoon.tsx      # placeholder for stub routes
│   ├── hooks/
│   │   └── use-toast.ts        # toast store + hook
│   ├── lib/
│   │   └── utils.ts            # `cn` class-merge helper
│   ├── App.tsx                 # top-level router (stubs)
│   ├── main.tsx                # StrictMode + providers
│   └── index.css               # Tailwind + theme + fonts
├── tailwind.config.js          # navy palette + theme extension
├── components.json             # shadcn/ui config
├── postcss.config.js
├── vite.config.ts              # `@/` path alias
└── tsconfig.app.json           # `@/*` path mapping
```

## Theme

The dark navy palette is defined in `tailwind.config.js`:

| Token            | Hex       | Usage                              |
|------------------|-----------|------------------------------------|
| `navy-950`       | `#0a192f` | Page background                    |
| `navy-900`       | `#0d1b2a` | Cards / surfaces                   |
| `navy-800`       | `#102a43` | Elevated surfaces                  |
| `navy-700`       | `#1b3a5f` | Borders / dividers                 |
| `accent`         | `#00a8ff` | Primary actions, links, highlights |
| `gold`           | `#fbbf24` | Champion, top scorer, awards       |
| `status.safe`    | `#22c55e` | Qualified (SAFE)                   |
| `status.race`    | `#eab308` | In race (IN_RACE)                  |
| `status.eliminated` | `#ef4444` | Eliminated                     |

Fonts: Rajdhani / Oswald for display & headings, Inter for body text.
Body background includes a radial spotlight gradient anchored at the top.

## Routes (stubbed)

All routes render placeholder `ComingSoon` components for now:

- `/` — Dashboard
- `/groups` — Groups & standings
- `/fixtures` — Fixtures (week/day)
- `/knockout` — Knockout bracket
- `/scorers` — Top scorers leaderboard
- `/stats` — Tournament statistics
- `/players` — Players list
- `/players/:id` — Player profile
- `/matches/:id` — Match detail
- `/login` — Admin login
- `/admin/*` — Admin panel (placeholder; ProtectedRoute lands in task 3.4)

## shadcn/ui components

Pre-built in `src/components/ui/`:

`button`, `card`, `dialog`, `dropdown-menu`, `form`, `input`, `label`,
`select`, `table`, `tabs`, `toast` (+ `toaster`), `tooltip`, `badge`,
`avatar`, `skeleton`.

Add more with `npx shadcn@latest add <name>` — `components.json` is already
configured with the `@/` alias and Tailwind setup.
