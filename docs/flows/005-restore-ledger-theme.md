# 005 — Restore "Barter Ledger" theme on the SaaS layout

## Entry point
Theme is resolved before React mounts and then applied entirely through CSS:

1. `frontend/index.html`
   - an inline script reads `localStorage['skillswap.theme']` and sets `<html data-theme="light|dark">`
   - loads the Fraunces, Plus Jakarta Sans and JetBrains Mono fonts
   - sets the ink + terracotta favicon
2. `frontend/src/main.tsx` imports `index.css` and renders `<ThemeProvider>` (`src/context/ThemeContext.tsx`). `cycleTheme()` updates `data-theme` at runtime.

## Call / resolution order
```
index.html (data-theme) ──► src/index.css
                              :root / [data-theme='dark'] CSS vars
                              (--bg-*-rgb, --text-*, --border-strong-rgb, --shadow-color, --grain-opacity, --grid-line)
                              @layer base: body paper grain, h1–h3 Fraunces, ::selection, focus ring
                                   │
tailwind.config.js ◄───────────────┘ (colors/shadows reference the vars)
  colors.canvas/surface/subtle/line-strong → rgb(var(--…-rgb) / <alpha>)
  colors.indigo|brand|orange → terracotta, emerald|green → forest, amber|yellow → ochre,
  rose|red → brick, slate|gray → stone, purple|violet → plum, blue|sky → inkBlue
  boxShadow sm/card/card-hover/lg/modal → hard offset ink shadows
  borderRadius md/lg/xl/2xl → 4/6/8/12px
  fontFamily.display → Fraunces
       │
       ▼
components/ui/* primitives ──► pages/* and components/layout/AppShell.tsx
(Button, Card, Modal, Badge, Input, Select, Textarea)
```
Every page keeps its existing JSX classes (`bg-indigo-600`, `text-emerald-700`, …). They resolve through the remapped scales to ledger colours.

## Who calls what
- `AppShell` renders the sidebar (`NavLink` active state), the sticky header and `<Outlet/>` for pages. Pages compose `Card`, `Button`, `Badge`/`StatusBadge`, `Modal` and form inputs.
- `StatusBadge` → `Badge(variant)`. Variant colours come from the remapped palette (Draft = stone, Offered = ink-blue, Countered = plum, Accepted = terracotta, PendingVerification = ochre, Refuted = brick, Completed = forest).
- `ConfirmDialog` → `Modal`.

## What changed in this cycle
| File | Change |
|---|---|
| `frontend/tailwind.config.js` | Ledger palette scales override Tailwind defaults. Hard shadows, tighter radii, `display` font, `line-strong`. RGB-channel colours so opacity modifiers work. |
| `frontend/src/index.css` | Paper/ink tokens (light + dark), RGB channel vars, paper grain, Fraunces headings, terracotta selection, drafting-line grid. |
| `frontend/index.html` | Fraunces font, old favicon, dropped indigo selection classes. |
| `components/ui/Button.tsx` | Ink border + offset shadow with lift-on-hover / press-on-active. Variant tints adjusted for contrast. |
| `components/ui/Card.tsx` | 1.5px ink border. Hoverable cards lift with a bigger offset shadow. |
| `components/ui/Modal.tsx` | Ink border, hard modal shadow, Fraunces title, warm backdrop. |
| `components/ui/Badge.tsx` | "Stamp" style: mono, uppercase, tracked, square-ish. |
| `components/ui/Input/Select/Textarea.tsx` | Sunken paper fill, stronger border, white-on-focus, terracotta ring. |
| `components/layout/AppShell.tsx` | Paper sidebar/header with ink rules, ink-filled active nav item, ink brand glyph with terracotta dot, serif wordmark. |
| `pages/Landing/Login/Register` | Brand glyph + serif wordmark. Removed blurred glow blobs. |
| `pages/*` | `h1`/`h2` weights → `font-semibold` to suit Fraunces. |
