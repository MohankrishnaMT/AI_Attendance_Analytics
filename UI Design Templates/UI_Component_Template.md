# UI Component Template
## MouriTech — AI Attendance & Performance Analytics

> **How to use this template:** Reference these verified component patterns whenever adding or modifying UI in `frontend/src/main.js` and `frontend/src/styles/` (`global.css`, `app.css`, `reports.css`). Every component must work in **Light** and **Dark** themes, escape dynamic text with `esc()`, and stay responsive across desktop, tablet, and mobile viewports.

---

## 1. Full Project Component Inventory

| # | Component | Primary Classes / Selectors | Pages Used | Interactive Behavior |
| :---: | --- | --- | --- | --- |
| 1 | **Sidebar Navigation** | `.sidebar`, `.sidebar-collapsed`, `.brand-card`, `.nav-label` | All authenticated | Collapses `228px` → `64px` icon rail; tooltips on hover when collapsed; active highlight `#234244`. |
| 2 | **User Profile Dropup** | `.sidebar-user`, dropup menu | All authenticated | Opens upward menu (`Profile`, `Change password`, `Sign out`); no upward caret arrow; no white box behind logo. |
| 3 | **Topbar Header** | `.topbar`, `.topbar-left`, `.top-actions`, `.crumb` | All authenticated | Sticky header; sidebar toggle button, uppercase page crumb, theme toggle, Sign out, formatted current date. |
| 4 | **Page Heading Row** | `.page-heading`, `.eyebrow`, `.heading-actions` | All authenticated | Left eyebrow + title + muted subtitle; right action buttons (`.outline`, `.primary`). |
| 5 | **Rounded Pill Filter Bar** | `.dash-toolbar`, `.page-toolbar`, `.filter-field`, `.filter-label` | Dashboard, Employees, Attendance, Leaves, Performance, Reports, Insights, Audit | Uppercase field labels over rounded pill controls (`border-radius: 999px`) + `.dash-reset-btn`. |
| 6 | **Searchable Employee Combobox** | `.combo-pill`, `[data-searchable="employee"]`, `.combo-menu` | Attendance, Leaves, Performance, Modals | Type-to-filter employee options by code/name; clear button (`×`); closes on outside click. |
| 7 | **Date Range Pill** | `.date-range-pill`, `.range-sep` | Dashboard, Attendance, Reports, Insights | Calendar SVG icon + start `<input type="date">` `→` end `<input type="date">`. |
| 8 | **KPI Summary Card** | `.kpi-grid`, `.kpi-card`, `.kpi-head` | Dashboard | 4-column grid (`2-col` on `≤ 1050px`); displays label, SVG icon, `29px` Manrope value, helper note. |
| 9 | **Progress / Department Row** | `.dept-chart`, `.dept-row`, `.progress` | Dashboard, Employee Summary | Horizontal percentage bar (`#278b72`) with department name, rate `%`, check-ins, and employee count. |
| 10 | **Sticky Data Table + Pager** | `.table-panel`, `.table-wrap`, `th.sortable`, `.pager` | All CRUD / Audit pages | Scrollable (`max-height: calc(100vh - 295px)`), sticky `<thead>`, asc/desc sort indicators, 15 rows/page. |
| 11 | **Status Pill Badge** | `.status-pill` + semantic modifier | Attendance, Leaves | Rounded pill badges for `Present`, `Late`, `Half day`, `Absent`, `Leave`, `Pending`, `Approved`, `Rejected`. |
| 12 | **Action Modal Dialog** | `.modal-backdrop`, `.modal-card`, `.resource-modal-card` | Forms, Employee Summary, Bulk Mark, Leave Balance, Change Password | Centered dialog with close `×`, inline `#resource-form-error`, `Cancel` + `Save` footer; closes on `Escape`. |
| 13 | **Attendance Import Strip** | `.upload-row`, `.upload-box`, `#attendance-file` | Attendance (`Admin`, `HR`) | Dashed file upload trigger (`.xlsx`, `.xlsm`, `.csv`) + description + `Download template` button. |
| 14 | **Reports Extract Dropdown** | `.extract-dd`, `.extract-btn`, `.extract-menu`, `.extract-item` | Reports | Per-card `Extract ▾` dropdown with `CSV`, `XLSX`, `PDF` export buttons; closes on outside click. |
| 15 | **Floating Draggable AI Button** | `.ai-fab`, `.ai-fab-img`, `.ai-fab-popup` | All except AI HR Assistant | Uses `/images/ai-chat-icon.png`; draggable across viewport; persists across SPA navigation; resets to bottom-right on full refresh; quick-ask popup redirects to `/assistant` on submit. |
| 16 | **AI Chat Message & Chips** | `.ai-empty`, `.ai-chip-grid`, `.ai-chip`, chat bubbles | AI HR Assistant | Empty-state suggested prompts, user/assistant turns, follow-up chips, error cards, saved chat list with rename/description/delete. |
| 17 | **Alerts & Toast** | `.error-banner`, `.success-banner`, `.error-message` | Global | Dismissible inline feedback banners and transient confirmation toasts. |

---

## 2. Copy-Paste Reference Patterns

### A. Rounded Pill Filter Toolbar
```html
<section class="dash-toolbar page-toolbar" aria-label="Attendance filters">
  <div class="dash-controls">
    <div class="filter-field">
      <span class="filter-label">Employee</span>
      <div class="combo-pill">
        <select id="filter-emp" data-searchable="employee" aria-label="Employee filter">
          <option value="">All employees</option>
        </select>
      </div>
    </div>
    <div class="filter-field">
      <span class="filter-label">Date Range</span>
      <div class="date-range-pill">
        <!-- calendar SVG -->
        <input id="filter-start" type="date" aria-label="Start date">
        <span class="range-sep">→</span>
        <input id="filter-end" type="date" aria-label="End date">
      </div>
    </div>
    <div class="filter-field">
      <span class="filter-label">Department</span>
      <div class="dept-select-pill">
        <!-- department SVG -->
        <select id="filter-dept" aria-label="Department filter">
          <option value="">All departments</option>
        </select>
      </div>
    </div>
  </div>
  <button type="button" id="clear-filters" class="dash-reset-btn">Reset</button>
</section>
```

### B. Sticky Scrollable Data Table
```html
<section class="panel table-panel">
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th data-sort="attendance_date" class="sortable">DATE <span class="sort-ind"></span></th>
          <th data-sort="employee" class="sortable">EMPLOYEE <span class="sort-ind"></span></th>
          <th data-sort="status" class="sortable">STATUS <span class="sort-ind"></span></th>
          <th>ACTIONS</th>
        </tr>
      </thead>
      <tbody id="resource-tbody"></tbody>
    </table>
  </div>
  <div id="resource-pager" class="pager"></div>
</section>
```

### C. Modal Dialog (Create / Edit / Summary / Balance)
```html
<div id="resource-modal" class="modal-backdrop" hidden>
  <form id="resource-form" class="modal-card resource-modal-card" role="dialog" aria-modal="true">
    <div class="panel-heading">
      <h2 id="resource-form-title">New record</h2>
      <button type="button" class="quiet-button" data-action="toggle-form" aria-label="Close">×</button>
    </div>
    <div id="resource-form-error" class="error-banner" hidden></div>
    <div class="form-grid">
      <label>Field label
        <input name="field_name" type="text" required>
      </label>
    </div>
    <div class="form-actions">
      <button type="button" class="outline" data-action="toggle-form">Cancel</button>
      <button type="submit" class="primary">Save</button>
    </div>
  </form>
</div>
```

### D. Reports `Extract ▾` Dropdown
```html
<div class="extract-dd">
  <button type="button" class="outline extract-btn" data-extract-toggle aria-expanded="false">
    Extract ▾
  </button>
  <div class="extract-menu" hidden>
    <button type="button" class="extract-item" data-type="attendance" data-format="csv">CSV</button>
    <button type="button" class="extract-item" data-type="attendance" data-format="xlsx">XLSX</button>
    <button type="button" class="extract-item" data-type="attendance" data-format="pdf">PDF</button>
  </div>
</div>
```

### E. KPI Card
```html
<article class="kpi-card">
  <div class="kpi-head">
    <span>Attendance rate</span>
    <!-- inline SVG icon -->
  </div>
  <strong>92.4%</strong>
  <small>Based on 616 recorded entries</small>
</article>
```

### F. Status Pill Variants
```html
<span class="status-pill present">Present</span>
<span class="status-pill late">Late</span>
<span class="status-pill">Half day</span>
<span class="status-pill absent">Absent</span>
<span class="status-pill pending">Pending</span>
<span class="status-pill approved">Approved</span>
<span class="status-pill rejected">Rejected</span>
```

---

## 3. Interaction State Matrix
| State | Visual & Behavioral Rule |
| --- | --- |
| **Default** | Clean border (`#e9ede9` / `#dce2dd`), crisp contrast, no stray outlines or text carets. |
| **Hover** | Subtle background tint / border accent; pointer cursor on clickable items only. |
| **Focus** | Keyboard focus visible on inputs, selects, buttons, and links. |
| **Active / Open** | Nav link `#234244` fill; dropdown/combobox adds `.open` and sets `aria-expanded="true"`. |
| **Loading / Submitting** | Disable button (`disabled = true`), `opacity: .65; cursor: wait`, clear action label (e.g., `Signing in…`). |
| **Empty** | Centered `.empty` text (`#929b96`, `padding: 30px`) with no broken borders. |
| **Error** | Inline `.error-banner` (`#fff0ee` bg / `#9a3939` text) or `.error-message` without erasing user input. |
| **Success** | `.success-banner` (`#edf7ef` bg / `#27694a` text) or transient toast notification. |

---

## 4. New Component Specification Template (Fill When Adding)
- **Component Name:** `[Name]`
- **Purpose:** `[1–2 sentences]`
- **Target File(s):** `frontend/src/main.js`, `frontend/src/styles/app.css`
- **Props / Data Inputs:** `[List required JSON fields / attributes]`
- **Events Emitted:** `[Click / Change / Submit / Escape]`
- **Accessibility:**
  - [ ] `aria-label` on icon-only controls
  - [ ] `role="dialog"` & `aria-modal="true"` on modals
  - [ ] `type="button"` on non-submit buttons
  - [ ] All dynamic HTML passed through `esc()`
- **Verification:**
  - [ ] Tested in **Light Mode** and **Dark Mode**
  - [ ] Tested in **Expanded Sidebar (`228px`)** and **Collapsed Rail (`64px`)**
  - [ ] Tested on **Tablet (`≤ 1050px`)** and **Mobile (`≤ 680px`)**
