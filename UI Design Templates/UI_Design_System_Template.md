# UI Design System Template
## MouriTech — AI Attendance & Performance Analytics

> Complete visual identity, design tokens, typography scale, color systems, spacing, motion, iconography, and brand asset standards extracted from `frontend/src/styles/global.css`, `app.css`, and `reports.css`.

---

## 1. Brand Identity & Design Principles
- **Brand Name:** MouriTech — Employee Analytics
- **Voice & Tone:** Calm, transparent, operational, human-centered (analytics inform humans — never rank or judge people).
- **Aesthetic:** Clean teal-and-neutral workspace with rounded pill filter controls, crisp hairline borders, sticky tables, and balanced Light / Dark modes.
- **Core Principles:**
  1. **Clarity over decoration** — exact formulas and definitions displayed alongside KPIs.
  2. **Consistent density** — generous breathing room on Dashboard, compact scannable rows on CRUD tables.
  3. **Zero accidental noise** — no blinking cursor carets on mouse clicks, no white boxes behind logos, no unnecessary clutter.

---

## 2. Typography Scale
- **Body / UI Font Stack:** `'DM Sans', sans-serif`
- **Display / Headings / Metrics Font Stack:** `'Manrope', sans-serif`
- **Smoothing:** `font-synthesis: none; text-rendering: optimizeLegibility; font-smooth: always;`

| Token / Role | Font | Desktop Size | Mobile Size (`≤ 680px`) | Weight | Tracking / Line Height |
| --- | --- | :---: | :---: | :---: | --- |
| Login Art Headline | Manrope | `48px` | `34px` | `600` | `-2px` / `1.15` |
| Big Pulse Rate (`.big-rate`) | Manrope | `42px` | `34px` | `700` | Default |
| Page Title (`h1`) | Manrope | `30px` | `21px` | `700` | `-1px` |
| KPI Figure (`.kpi-card strong`) | Manrope | `29px` | `21px` | `700` | Default |
| Login Form Heading (`h2`) | Manrope | `22px` | `20px` | `700` | Default |
| Panel Heading (`h2`) | Manrope | `18px` | `16px` | `700` | Default |
| Body Text | DM Sans | `16px` | `15px` | `400` | `1.5` |
| Sidebar Nav Link | DM Sans | `16px` | `14px` | `400–500` | Default |
| Muted Copy (`.muted`) | DM Sans | `14–15px` | `13px` | `400` | `1.5` |
| Buttons / Inputs / Labels | DM Sans | `13–14px` | `13px` | `400–500` | Default |
| Table Cell (`td`) | DM Sans | `13px` | `12px` | `400` (`600` col 1) | Default |
| Table Header (`th`) | DM Sans | `11px` | `10px` | `600` | `1px`, uppercase |
| Crumb / Eyebrow / Filter Label | DM Sans | `11–12px` | `10px` | `700` | `1.5px`, uppercase |
| Status Pill | DM Sans | `12px` | `11px` | `500` | Default |

---

## 3. Color System

### 3.1 Light Mode Palette (Default)
| Token / Role | Hex | Usage |
| --- | --- | --- |
| `--brand-primary` | `#176f65` | Primary buttons, active borders, submit CTAs |
| `--brand-accent-bar` | `#278b72` | Progress bar fill |
| `--brand-chart-dot` | `#167c72` | Chart legend marker & accents |
| `--brand-link` | `#26776c` / `#327e6a` | Text links, department rate values, focus footer |
| `--sidebar-bg` | `#112a2b` | Fixed left navigation rail & login backdrop |
| `--sidebar-active` | `#234244` | Active sidebar navigation link background |
| `--sidebar-divider` | `#284344` | Horizontal rule above user profile dropup |
| `--sidebar-text` | `#b5c2bb` / `#acbdb6` | Default nav link & sidebar copy |
| `--sidebar-muted` | `#78968d` / `#91a69e` | Workspace tag, role subtitle |
| `--canvas-bg` | `#f7f8f6` | Main content area background |
| `--surface-bg` | `#ffffff` | Topbar, KPI cards, tables, modals, report cards |
| `--surface-soft` | `#f0f4ef` | Workforce Pulse / focus panel |
| `--surface-track` | `#dae3da` | Progress bar track |
| `--border-subtle` | `#e9ede9` / `#edf0ed` | Card borders & table row separators |
| `--border-control` | `#dce2dd` / `#e0e6e1` | Outline buttons, form inputs, selects |
| `--ink-primary` | `#172126` | Page titles, headings, primary figures |
| `--ink-secondary` | `#53615b` / `#64716b` | Labels, table cells, outline button text |
| `--ink-muted` | `#89928e` / `#9aa39e` | Helper text, date stamp, empty state copy |

### 3.2 Semantic Status Colors
| Semantic State | Background | Foreground | Classes |
| --- | --- | --- | --- |
| **Success / Good** | `#e8f4ec` / `#edf7ef` | `#34704b` / `#27694a` | `.status-pill.present`, `.approved`, `.good`, `.success-banner` |
| **Warning / Pending** | `#fff3e4` | `#9a6c28` | `.status-pill.pending`, `.late` |
| **Danger / Error** | `#fff0ee` | `#a44b45` / `#9a3939` | `.status-pill.absent`, `.rejected`, `.error-banner` |
| **Neutral / Default** | `#f1f3f1` | `#747f78` | `.status-pill`, `Half day` |

### 3.3 Dark Mode (`:root[data-theme="dark"]`)
- Toggled via the topbar moon/sun icon button; persisted in `localStorage`.
- Sticky table headers use `#162328` fill with `#25383f` inset bottom divider.
- Login card automatically switches between **white** (light mode) and **deep teal** (dark mode).
- `:-webkit-autofill` rules keep browser-autofilled inputs seamlessly matched to the active theme.

---

## 4. Spacing, Layout Metrics & Border Radius
| Element | Value | Notes |
| --- | --- | --- |
| Sidebar Width (Expanded) | `228px` | `190px` on `≤ 1050px` |
| Sidebar Width (Collapsed) | `64px` | Icon-only rail with tooltips |
| Topbar Height | `70px` | `52px` on `≤ 680px` |
| Content Padding | `34px 42px 50px` | `28px` tablet · `22px 16px` mobile |
| Card Padding | `17px–21px` | Consistent internal rhythm |
| Grid Gap (KPI / Report) | `14px–15px` | `8px` on mobile KPIs |
| Table Scroll Height | `calc(100vh - 295px)` | `65vh` on mobile |
| Card / Panel Radius | `7px` | `.kpi-card`, `.panel`, `.report-card` |
| Button / Input Radius | `5px` | `.primary`, `.outline`, `.form-grid` |
| Filter Pill Radius | `999px` | Rounded pill filter toolbar & reset button |
| Status Pill Radius | `20px` | Inline status badges |
| Avatar Radius | `50%` | `31px × 31px` circular monogram |

---

## 5. Brand Assets (`frontend/public/images/`)
| Asset File | Size / Format | Primary Usage | Rules |
| --- | --- | --- | --- |
| `mouritech-icon.png` | `256×256` PNG | Sidebar mark, browser favicon, login stacked lockup | Transparent background — no white box |
| `mouritech-wordmark.png` | `800×80` PNG | Expanded sidebar & login stacked lockup | White wordmark for dark teal surfaces |
| `mouritech-logo.png` | `600×301` PNG | Full vertical stacked brand asset | Backup / print / PDF export |
| `ai-chat-icon.png` | `256×256` PNG | Floating draggable AI HR Assistant button | Transparent cutout |
| `favicon.svg` | SVG | Legacy vector favicon asset | Optional fallback |

---

## 6. Iconography & Motion Rules
- **Icon Style:** Inline SVGs (`width="14–18"`, `height="14–18"`, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.8–2"`, rounded caps/joins).
- **Cursor Hygiene:** Prevent blinking text carets on non-editable mouse clicks.
- **Logo Behavior:** Sidebar logo is non-interactive branding (does not link to Dashboard).
- **Motion:** Keep transitions subtle (`150ms–200ms`) for hover, sidebar collapse, dropdown open, and modal display.

---

## 7. Design System Update Checklist
- [ ] New colors checked for contrast in **both Light and Dark** modes.
- [ ] New controls reuse existing pill (`999px`) or standard (`5px`) radii — no ad-hoc border styles.
- [ ] New typography uses `Manrope` (headings/KPIs) or `DM Sans` (body/controls).
- [ ] New static images placed inside `frontend/public/images/` and referenced as `/images/<file>`.
- [ ] Verified `npm.cmd --prefix frontend run build` succeeds after CSS edits.
