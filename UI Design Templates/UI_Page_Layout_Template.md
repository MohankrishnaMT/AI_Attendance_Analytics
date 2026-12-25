# UI Page Layout Template
## MouriTech — AI Attendance & Performance Analytics

> Structural blueprints, content zones, filter configurations, and responsive rules for every page in **MouriTech — AI Attendance & Performance Analytics** (`frontend/src/main.js`).

---

## 1. Global Authenticated Shell Frame (`frame()`)

```text
┌────────────────────┬──────────────────────────────────────────────────────┐
│  [Logo] MOURI TECH │ [≡]  PAGE CRUMB         [◐] [Sign out]  Fri, Dec 25 │  Sticky Topbar (70px)
│  EMPLOYEE ANALYTICS├──────────────────────────────────────────────────────┤
│                    │                                                      │
│  [grid] Dashboard  │  EYEBROW LABEL                                       │
│  [user] Employees  │  Page Heading                    [Outline] [+ Add]   │
│  [bldg] Departments│  Supporting subtitle                                 │
│  [cal]  Attendance │                                                      │
│  [leaf] Leaves     │  ┌────────────────────────────────────────────────┐  │
│  [line] Performance│  │ Rounded Pill Filter Bar               [Reset]  │  │
│  [file] Reports    │  └────────────────────────────────────────────────┘  │
│  [star] Insights   │                                                      │
│  [chat] AI HR Asst │  ┌────────────────────────────────────────────────┐  │
│  [shld] Users*     │  │ Primary Content (KPIs / Charts / Sticky Table) │  │
│  [list] Audit*     │  └────────────────────────────────────────────────┘  │
│                    │                                                      │
│  ────────────────  │                                             ( AI )   │  Draggable FAB
│  (MK) Mohan Krishna│                                                      │  (bottom-right default)
│       Admin        │                                                      │
└────────────────────┴──────────────────────────────────────────────────────┘
  * Admin only (hidden for HR and Manager)
```

### Shell Behavior Rules
- **Sidebar Toggle (`[≡]`):** Switches between `228px` expanded and `64px` collapsed icon rail.
- **No `WORKSPACE /` prefix** in topbar crumb — displays current page name only (e.g., `ATTENDANCE`).
- **User Dropup:** Clicking bottom-left user card opens upward menu (`Profile`, `Change password`, `Sign out`) with no upward caret arrow.
- **Full Page Refresh:** While logged in, reloading any route resets URL to `/` and loads **Dashboard**; clicking sidebar links navigates normally.
- **Floating AI Button:** Draggable anywhere on screen; position persists across SPA page switches and resets to bottom-right on full refresh. Hidden on `/assistant`.

---

## 2. Page-by-Page Layout Blueprints

### A. Login Page (`/login`)
```text
┌──────────────────────────────┬──────────────────────────────┐
│  Deep Teal Panel (#112a2b)   │  Deep Teal Panel (#112a2b)   │
│                              │                              │
│     [MouriTech Icon]         │    ┌────────────────────┐    │
│       MOURI TECH®            │    │ WELCOME BACK       │    │
│                              │    │ Sign in to account │    │
│  [EMPLOYEE ANALYTICS]        │    │                    │    │
│  Make every workday count.   │    │ Email address      │    │
│  Short description...        │    │ [________________] │    │
│                              │    │ Password           │    │
│  • Live Attendance & Trends  │    │ [____________][👁] │    │
│  • Leave & Balance Tracking  │    │ [   Sign in →    ] │    │
│  • Local AI HR Assistant     │    └────────────────────┘    │
└──────────────────────────────┴──────────────────────────────┘
```
- Light mode: **white** Sign In card. Dark mode: **deep teal** Sign In card.
- No Demo credentials box; autofill styled seamlessly in both modes.

### B. Dashboard (`/`)
1. **Heading:** `Good morning, <First Name> ✳` + `View reports ↗`.
2. **Filter Toolbar:** Date Range pill · Quick Presets (`7d`, `14d`, `30d`, `This month`) · Department pill · `Reset`.
3. **KPI Row (4-col):** Active Employees · Attendance Rate · Present/Late/Half day · Pending Leaves.
4. **Overview Grid (`1.6fr / 1fr`):**
   - Left panel: Department breakdown progress bars + explicit rate formula note.
   - Right panel (`.focus-panel`): Big attendance rate (`42px`), active employees, pending leaves, `See transparent data summary ↗`.

### C. Employees (`/employees`)
1. **Heading:** `Employees` + `＋ Add employee` *(Admin/HR only)*.
2. **Filter Toolbar:** Search pill (`name, email or ID`) · Department pill · Status pill (`Active only` / `Inactive only`) · `Reset`.
3. **Table:** Sticky `<thead>`, sortable columns, View summary popup (`GET /api/employees/{id}/summary`), Edit, Deactivate/Reactivate.

### D. Departments (`/departments`)
1. **Heading:** `Departments` + `＋ Add department` *(Admin/HR only)*.
2. **Table:** Department name, description, employee count, Delete guard (`409` if employees assigned).

### E. Attendance (`/attendance`)
1. **Heading:** `Attendance` + `Mark all` (bulk modal) + `＋ Add attendance`.
2. **Filter Toolbar:** Employee combobox pill · Date Range pill · Department pill · `Reset`.
3. **Import Strip** *(Admin/HR only)*: `Browse Excel/CSV` + format hint + `Download template`.
4. **Table:** Sticky `<thead>`, status pills, row Edit/Correct action, 15-row pager.

### F. Leaves (`/leaves`)
1. **Heading:** `Leaves` *(No `+ Add leave` button in admin portal)*.
2. **Filter Toolbar:** Employee combobox pill · Status pill (`Pending`, `Approved`, `Rejected`) · `View balance` button *(shown when employee selected)* · `Reset`.
3. **Modal:** Leave Balance popup (`GET /api/leaves/balance/{employee_id}`) showing Total / Used / Remaining quotas.
4. **Table:** Sticky `<thead>`, review actions (`Approve` / `Reject`).

### G. Performance (`/performance`)
1. **Heading:** `Performance` + `＋ Add performance`.
2. **Filter Toolbar:** Employee combobox pill · Period pill (`YYYY-MM`) · `Reset`.
3. **Table:** Sticky `<thead>`, human-entered `0–100` metric values, reviewer, notes, Edit modal.

### H. Reports (`/reports`)
1. **Heading:** `Reports`.
2. **Filter Toolbar:** Date Range pill · Department pill · `Reset`.
3. **3-Column `.report-grid`:**
   - **Attendance** card + `Extract ▾` (`CSV`, `XLSX`, `PDF`)
   - **Employees** card + `Extract ▾` (`CSV`, `XLSX`, `PDF`)
   - **Performance** card + `Extract ▾` (`CSV`, `XLSX`, `PDF`)

### I. Insights (`/insights`)
1. **Heading:** `Insights`.
2. **Filter Toolbar:** Date Range pill · Department pill · `Reset`.
3. **Insight Panel:** Plain-language arithmetic summary + human-decision disclaimer box (`.human-note`).

### J. AI HR Assistant (`/assistant`)
```text
┌────────────────────┬───────────────────────────────────────────────┐
│ Saved Chats        │ AI HR Assistant · [Status]  [Full screen]     │
│ [＋ New chat]      ├───────────────────────────────────────────────┤
│ • Chat title 1     │   [Suggested chips when empty]                │
│   Edit · Delete    │   User message bubble                         │
│ • Chat title 2     │   Assistant reply + follow-up chips           │
│   Edit · Delete    ├───────────────────────────────────────────────┤
│                    │ [Ask about employees, attendance…]   [Send]   │
└────────────────────┴───────────────────────────────────────────────┘
```
- **Full screen / Exit full screen** expands the workspace cleanly across the viewport.
- Every conversation persists in SQLite/PostgreSQL (`ai_chat_sessions` / `ai_chat_messages`) scoped to the signed-in user.

### K. Users (`/users`, Admin only) & Audit (`/audit`, Admin only)
- **Users:** Heading + `＋ Add user` + sticky table (name, username/email, role, active toggle).
- **Audit:** Heading + Action filter pill (`create`, `bulk_create`, `update`, `correct`, `deactivate`, `delete`, `import`, `review`, `export`, `change_password`) + `Reset` + sticky table.

---

## 3. Responsive Breakpoints Matrix
| Breakpoint | Sidebar | Topbar | Content Padding | KPI Grid | Overview / Reports | Forms | Table Max Height |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Desktop (`> 1050px`)** | `228px` / `64px` | `70px` | `34px 42px 50px` | `4 cols` | `1.6fr / 1fr` · `3 cols` | `2 cols` | `calc(100vh - 295px)` |
| **Tablet (`≤ 1050px`)** | `190px` | `70px` | `28px` | `2 cols` | `1 col` (stacked) | `2 cols` | `calc(100vh - 295px)` |
| **Mobile (`≤ 680px`)** | Top horizontal scroll nav | `52px` | `22px 16px` | `2 cols` | `1 col` | `1 col` | `65vh` |

---

## 4. New Page Layout Checklist
- [ ] Uses `frame(content, pageName)` so sidebar, topbar, theme toggle, and floating AI button render consistently.
- [ ] Includes page eyebrow, title, description, and role-gated actions.
- [ ] Uses rounded pill filter bar (`.dash-toolbar.page-toolbar`) with **Reset** button.
- [ ] Handles **Loading**, **Empty**, and **Error** states cleanly.
- [ ] Tested in **Light** and **Dark** modes across Desktop, Tablet, and Mobile.
