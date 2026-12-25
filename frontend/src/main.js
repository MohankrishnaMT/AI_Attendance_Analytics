import './styles/global.css';
import './styles/app.css';
import './styles/reports.css';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const PAGE_SIZE = 15;
const links = ['Dashboard','Employees','Departments','Attendance','Leaves','Performance','Reports','Insights','AI HR Assistant','Users','Audit'];
const ADMIN_ONLY = new Set(['Users','Audit']);
const ROUTE_SLUGS = { 'AI HR Assistant': 'assistant' };
const routeSlug = name => name === 'Dashboard' ? '' : (ROUTE_SLUGS[name] || name.toLowerCase());
const NAV_ICONS = {
  Dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  Employees: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  Departments: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/>',
  Attendance: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/>',
  Leaves: '<path d="M12 22c4-4 8-7.5 8-12a8 8 0 0 0-16 0c0 4.5 4 8 8 12z"/><circle cx="12" cy="10" r="2.5"/>',
  Performance: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  Reports: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/>',
  Insights: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/>',
  'AI HR Assistant': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
  Users: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  Audit: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/>'
};
const navIcon = name => `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICONS[name] || ''}</svg>`;
const config = {
  Employees:{
    endpoint:'/employees',eyebrow:'PEOPLE DIRECTORY',writeRoles:['Admin','HR'],
    columns:[['employee_code','ID'],['name','EMPLOYEE'],['department','DEPARTMENT'],['role','ROLE'],['email','EMAIL'],['is_active','STATUS']],
    fields:[['employee_code','Employee ID'],['name','Full name'],['email','Work email'],['role','Job title'],['department_id','Department','department'],['hire_date','Hire date','date'],['is_active','Active employee','checkbox']]
  },
  Departments:{
    endpoint:'/departments',eyebrow:'ORGANIZATION',writeRoles:['Admin','HR'],
    columns:[['name','DEPARTMENT'],['description','DESCRIPTION'],['employee_count','EMPLOYEES']],
    fields:[['name','Department name'],['description','Description']]
  },
  Attendance:{
    endpoint:'/attendance',eyebrow:'DAILY RECORDS',writeRoles:['Admin','HR','Manager'],
    columns:[['attendance_date','DATE'],['employee','EMPLOYEE'],['department','DEPARTMENT'],['status','STATUS'],['check_in','CHECK IN'],['remarks','NOTES']],
    fields:[['employee_id','Employee','employee'],['attendance_date','Date','date'],['status','Status','status'],['check_in','Check-in time','time'],['remarks','Notes']]
  },
  Leaves:{
    endpoint:'/leaves',eyebrow:'TIME OFF',writeRoles:['Admin','HR','Manager'],
    columns:[['employee','EMPLOYEE'],['leave_type','TYPE'],['start_date','FROM'],['end_date','TO'],['reason','REASON'],['status','STATUS']],
    fields:[['employee_id','Employee','employee'],['start_date','Start date','date'],['end_date','End date','date'],['leave_type','Leave type','leave_type'],['reason','Reason']]
  },
  Performance:{
    endpoint:'/performance',eyebrow:'REVIEW METRICS',writeRoles:['Admin','HR','Manager'],
    columns:[['employee','EMPLOYEE'],['review_period','PERIOD'],['metric_name','METRIC'],['metric_value','VALUE'],['reviewer','REVIEWER'],['notes','NOTES']],
    fields:[['employee_id','Employee','employee'],['review_period','Review period (YYYY-MM)'],['metric_name','Metric'],['metric_value','Value (0–100)','number'],['notes','Context']]
  },
  Users:{
    endpoint:'/users',eyebrow:'ACCESS CONTROL',writeRoles:['Admin'],
    columns:[['name','NAME'],['username','EMAIL'],['role','ROLE'],['is_active','STATUS']],
    fields:[['name','Full name'],['username','Email'],['password','Password (min 8 chars)','password'],['role','Role','role']]
  },
  Audit:{
    endpoint:'/audit',eyebrow:'SECURITY & TRACEABILITY',writeRoles:[],
    columns:[['created_at','TIME'],['actor','ACTOR'],['action','ACTION'],['entity','ENTITY'],['entity_id','TARGET ID'],['details','DETAILS']],
    fields:null
  }
};
const OPTIONAL_FIELDS = new Set(['employee_code','department_id','hire_date','is_active','remarks','description','check_in','notes']);
const NULLABLE_FIELDS = new Set(['department_id','check_in','hire_date']);
const STATUS_ORDER = ['Present','Late','Half day','Absent','Leave'];

let user = null;
let currentRows = [];
let currentPage = 1;
let sortState = { key: null, dir: 'asc' };
let searchTimer = null;
let currentAllowActions = false;
let sidebarCollapsed = localStorage.getItem('sidebar_collapsed') === '1';
let theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
let aiChatHistory = [];
let aiSending = false;
let aiFullscreen = false;
let aiSavedChats = [];
let aiActiveChatId = null;
let aiChatsOwner = null;
let aiPendingPrompt = null;
let aiFabDragMoved = false;
let aiFabPos = null;

function getSavedFabPos() {
  try {
    const p = JSON.parse(localStorage.getItem('ai_fab_pos') || 'null');
    if (p && typeof p.left === 'number' && typeof p.top === 'number') return p;
  } catch {}
  return null;
}

function clampFabPos(left, top, size) {
  const pad = 12;
  return {
    left: Math.max(pad, Math.min(window.innerWidth - size - pad, left)),
    top: Math.max(pad, Math.min(window.innerHeight - size - pad, top)),
  };
}

function positionFabPopup(fab, popup) {
  if (!fab || !popup) return;
  const fr = fab.getBoundingClientRect();
  const pw = Math.min(360, window.innerWidth - 32);
  const gap = 12;
  const left = Math.max(16, Math.min(window.innerWidth - pw - 16, fr.right - pw));
  popup.style.left = `${left}px`;
  popup.style.right = 'auto';
  if (fr.top > 280) {
    popup.style.bottom = `${window.innerHeight - fr.top + gap}px`;
    popup.style.top = 'auto';
  } else {
    popup.style.top = `${fr.bottom + gap}px`;
    popup.style.bottom = 'auto';
  }
}

function applyFabPos(fab, pos) {
  if (!fab || !pos) return;
  const size = fab.offsetWidth || 52;
  const clamped = clampFabPos(pos.left, pos.top, size);
  fab.style.left = `${clamped.left}px`;
  fab.style.top = `${clamped.top}px`;
  fab.style.right = 'auto';
  fab.style.bottom = 'auto';
  return clamped;
}

function initDraggableFab() {
  const fab = document.querySelector('.ai-fab');
  if (!fab || fab.dataset.dragInit) return;
  fab.dataset.dragInit = '1';
  try { localStorage.removeItem('ai_fab_pos'); } catch {}
  if (aiFabPos) applyFabPos(fab, aiFabPos);

  let dragging = false;
  let startX = 0, startY = 0, originLeft = 0, originTop = 0;

  fab.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    aiFabDragMoved = false;
    const rect = fab.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    originLeft = rect.left;
    originTop = rect.top;
    fab.classList.add('dragging');
    fab.setPointerCapture?.(e.pointerId);
  });

  fab.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 5) aiFabDragMoved = true;
    if (!aiFabDragMoved) return;
    aiFabPos = applyFabPos(fab, { left: originLeft + dx, top: originTop + dy });
    const popup = document.querySelector('#ai-fab-popup');
    if (popup && !popup.hidden) positionFabPopup(fab, popup);
  });

  const endDrag = e => {
    if (!dragging) return;
    dragging = false;
    fab.classList.remove('dragging');
    fab.releasePointerCapture?.(e.pointerId);
  };
  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', endDrag);
}
const AI_SUGGESTED_QUESTIONS = [
  "How many employees are currently active?",
  "Give me today's attendance summary.",
  "What is the overall attendance rate?",
  "Which department has the highest attendance rate?",
  "How many leave requests are pending?",
  "Explain the attendance trend this month.",
  "Summarize the available performance metrics.",
  "What is the difference between Present, Late and Half day?"
];

function applyTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1619' : '#112a2b');
  document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
    const isDark = theme === 'dark';
    btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = themeIcon(isDark);
  });
}

const themeIcon = isDark => isDark
  ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
  : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

applyTheme(theme);

const esc = value => String(value ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDateStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const getUser = () => { try { return JSON.parse(localStorage.getItem('attendance_user') || 'null'); } catch { return null; } };
const canWrite = name => !config[name]?.writeRoles || config[name].writeRoles.includes(user?.role);
const fmtTime = iso => {
  if (!iso) return '—';
  const d = new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString(undefined, { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
};

function toast(message, kind = 'success') {
  let host = document.querySelector('#toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.className = 'toast-host';
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => { el.classList.add('toast-out'); setTimeout(() => el.remove(), 220); }, 3200);
}

function confirmDialog(title, message, confirmLabel = 'Confirm', danger = false) {
  return new Promise(resolve => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p class="muted">${esc(message)}</p><div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Cancel</button><button type="button" class="${danger ? 'danger-btn' : 'primary'}" data-modal="ok">${esc(confirmLabel)}</button></div></div>`;
    const finish = result => { backdrop.remove(); resolve(result); };
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.dataset.modal === 'cancel') finish(false);
      if (e.target.dataset.modal === 'ok') finish(true);
    });
    document.body.appendChild(backdrop);
    backdrop.querySelector('[data-modal="ok"]')?.focus();
  });
}

function openProfileModal() {
  document.querySelector('#profile-modal')?.remove();
  const initials = (user?.name || 'HR').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  const backdrop = document.createElement('div');
  backdrop.id = 'profile-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><div class="panel-heading"><h3>My Profile</h3><button type="button" class="quiet-button" data-modal="cancel" aria-label="Close">×</button></div><div class="user-profile-hero"><div class="avatar user-profile-avatar">${esc(initials)}</div><div><strong>${esc(user?.name || 'User')}</strong><span class="status-pill action-pill">${esc(user?.role || 'HR')}</span></div></div><div class="profile-grid" style="margin:14px 0 18px"><div><small>Name</small><strong>${esc(user?.name || '—')}</strong></div><div><small>Role</small><strong>${esc(user?.role || '—')}</strong></div><div style="grid-column:1 / -1"><small>Email</small><strong>${esc(user?.email || '—')}</strong></div></div><div class="modal-actions"><button type="button" class="outline" data-profile-pw>Change password</button><button type="button" class="primary" data-modal="cancel">Close</button></div></div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop || e.target.dataset.modal === 'cancel') close();
    if (e.target.hasAttribute('data-profile-pw')) { close(); openPasswordModal(); }
  });
  document.body.appendChild(backdrop);
}

function openPasswordModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><h3>Change password</h3><p class="muted">Enter your current password and a new password (at least 8 characters).</p><form id="pw-form" class="modal-form"><label>Current password<input name="current_password" type="password" required></label><label>New password<input name="new_password" type="password" minlength="8" required></label><label>Confirm new password<input name="confirm_password" type="password" minlength="8" required></label><div id="pw-error" class="error-message"></div><div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Cancel</button><button class="primary">Update password</button></div></form></div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.dataset.modal === 'cancel') close(); });
  backdrop.querySelector('#pw-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const errEl = backdrop.querySelector('#pw-error');
    if (f.get('new_password') !== f.get('confirm_password')) {
      errEl.textContent = 'New passwords do not match';
      return;
    }
    try {
      await api('/auth/change-password', { method:'POST', body:JSON.stringify({ current_password:f.get('current_password'), new_password:f.get('new_password') }) });
      close();
      toast('Password updated successfully');
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
  document.body.appendChild(backdrop);
  backdrop.querySelector('input')?.focus();
}

async function openLeaveBalanceModal(empId) {
  if (!empId) return;
  document.querySelector('#leave-balance-modal')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'leave-balance-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card leave-balance-card" role="dialog" aria-modal="true"><div class="panel-heading"><div><div class="eyebrow">LEAVE BALANCE</div><h2 id="lb-title">Loading…</h2></div><button type="button" class="quiet-button" data-modal="cancel" aria-label="Close">×</button></div><div id="lb-body"><div class="loading-placeholder">Calculating leave balance…</div></div></div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop || e.target.dataset.modal === 'cancel') close();
  });
  document.body.appendChild(backdrop);

  try {
    const b = await api(`/leaves/balance/${empId}`);
    const emp = b.employee;
    const usedPct = Math.min(100, Math.round((b.used_leaves / Math.max(1, b.total_leaves)) * 100));
    backdrop.querySelector('#lb-title').textContent = `${emp.name} (${b.year})`;
    const typeRows = (b.by_type || []).map(t => {
      const quotaText = t.total === null ? 'Unlimited' : `${t.remaining} / ${t.total} left`;
      return `<div class="lb-type-card"><strong>${esc(t.leave_type)}</strong><span>${esc(quotaText)}</span><small>${t.used} used${t.pending ? ` · ${t.pending} pending` : ''}</small></div>`;
    }).join('');
    const histRows = (b.history || []).map(h =>
      `<tr><td>${esc(h.leave_type)}</td><td>${esc(h.start_date)}</td><td>${esc(h.end_date)}</td><td>${h.days}d</td><td>${esc(h.reason || '—')}</td><td><span class="status-pill ${String(h.status).toLowerCase()}">${esc(h.status)}</span></td></tr>`
    ).join('') || `<tr><td class="empty" colspan="6">No leave requests recorded for this employee</td></tr>`;
    backdrop.querySelector('#lb-body').innerHTML = `
      <div class="profile-meta" style="margin:4px 0 14px">
        <span class="status-pill ${emp.is_active ? 'active' : 'inactive'}">${emp.is_active ? 'Active' : 'Inactive'}</span>
        <span>${esc(emp.employee_code)}</span>
        <span>${esc(emp.department)}</span>
        <span>${esc(emp.role)}</span>
      </div>
      <div class="lb-kpi-grid">
        <div class="lb-kpi"><small>Total Leaves</small><strong>${b.total_leaves}</strong><span>paid days / year</span></div>
        <div class="lb-kpi lb-kpi-used"><small>Used (Approved)</small><strong>${b.used_leaves}</strong><span>days taken</span></div>
        <div class="lb-kpi lb-kpi-pending"><small>Pending</small><strong>${b.pending_leaves}</strong><span>days awaiting review</span></div>
        <div class="lb-kpi lb-kpi-rem"><small>Remaining</small><strong>${b.remaining_leaves}</strong><span>days available</span></div>
      </div>
      <div class="lb-progress-wrap">
        <div class="progress-label"><span>Annual paid leave used</span><strong>${usedPct}% (${b.used_leaves}/${b.total_leaves} days)</strong></div>
        <div class="progress"><span style="width:${usedPct}%"></span></div>
      </div>
      <div class="lb-types">${typeRows}</div>
      <h3 class="lb-subhead">Leave history</h3>
      <div class="table-wrap lb-history"><table><thead><tr><th>TYPE</th><th>FROM</th><th>TO</th><th>DAYS</th><th>REASON</th><th>STATUS</th></tr></thead><tbody>${histRows}</tbody></table></div>
      <div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Close</button></div>`;
  } catch (err) {
    backdrop.querySelector('#lb-body').innerHTML = `<div class="error-banner">${esc(err.message)}</div><div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Close</button></div>`;
  }
}

async function openEmployeeDrawer(empId) {
  const backdrop = document.createElement('div');
  backdrop.className = 'drawer-backdrop';
  backdrop.innerHTML = `<aside class="drawer-panel" role="dialog" aria-modal="true"><div class="drawer-head"><div><div class="eyebrow">EMPLOYEE PROFILE</div><h2>Loading…</h2></div><button type="button" class="quiet-button" data-drawer="close" aria-label="Close">×</button></div><div class="drawer-body"><div class="loading-placeholder">Loading employee summary…</div></div></aside>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.dataset.drawer === 'close') close(); });
  document.body.appendChild(backdrop);
  try {
    const s = await api(`/employees/${empId}/summary`);
    const emp = s.employee;
    backdrop.querySelector('.drawer-head h2').textContent = emp.name;
    backdrop.querySelector('.drawer-body').innerHTML = `
      <div class="profile-meta">
        <span class="status-pill ${emp.is_active ? 'active' : 'inactive'}">${emp.is_active ? 'Active' : 'Inactive'}</span>
        <span>${esc(emp.employee_code)}</span>
        <span>${esc(emp.department)}</span>
        <span>${esc(emp.role)}</span>
      </div>
      <div class="profile-grid">
        <div><small>Email</small><strong>${esc(emp.email)}</strong></div>
        <div><small>Hire date</small><strong>${esc(emp.hire_date)}</strong></div>
      </div>
      <section class="drawer-section">
        <div class="panel-heading"><h3>Attendance summary</h3><strong class="rate-accent">${s.attendance_rate}%</strong></div>
        <div class="progress"><span style="width:${s.attendance_rate}%"></span></div>
        <small class="muted" style="display:block;margin-top:6px">Based on ${s.attendance_total} recorded entr${s.attendance_total === 1 ? 'y' : 'ies'}</small>
        ${buildStatusStrip(s.status_breakdown)}
      </section>
      <section class="drawer-section">
        <h3>Recent attendance</h3>
        ${simpleTable([['attendance_date','DATE'],['status','STATUS'],['check_in','CHECK-IN'],['remarks','NOTES']], s.recent_attendance || [])}
      </section>
      <section class="drawer-section">
        <h3>Leave history</h3>
        ${simpleTable([['leave_type','TYPE'],['start_date','FROM'],['end_date','TO'],['status','STATUS']], s.leaves || [])}
      </section>
      <section class="drawer-section">
        <h3>Performance metrics</h3>
        ${simpleTable([['review_period','PERIOD'],['metric_name','METRIC'],['metric_value','VALUE'],['reviewer','REVIEWER']], s.performance || [])}
      </section>`;
  } catch (err) {
    backdrop.querySelector('.drawer-body').innerHTML = `<div class="error-banner">${esc(err.message)}</div>`;
  }
}

async function openBulkAttendanceModal() {
  let departments = [];
  try { departments = await api('/departments'); } catch {}
  const today = localDateStr(new Date());
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><h3>Bulk mark attendance</h3><p class="muted">Records the chosen status for active employees who do not already have an entry on that date. Existing records are kept unchanged.</p><form id="bulk-form" class="modal-form"><label>Date<input name="attendance_date" type="date" value="${today}" required></label><label>Status<select name="status">${['Present','Late','Half day','Absent','Leave'].map(s => `<option value="${s}">${s}</option>`).join('')}</select></label><label>Department (optional)<select name="department_id"><option value="">All active employees</option>${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></label><label>Check-in time<input name="check_in" type="time" value="09:00"></label><div id="bulk-error" class="error-message"></div><div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Cancel</button><button class="primary">Apply status</button></div></form></div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.dataset.modal === 'cancel') close(); });
  backdrop.querySelector('#bulk-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const deptVal = f.get('department_id');
    try {
      const r = await api('/attendance/bulk', {
        method:'POST',
        body:JSON.stringify({
          attendance_date: f.get('attendance_date'),
          status: f.get('status'),
          department_id: deptVal ? Number(deptVal) : null,
          check_in: f.get('check_in') || null
        })
      });
      close();
      toast(`Marked ${r.created} employee(s) ${r.status}${r.skipped ? ` (${r.skipped} already recorded)` : ''}`);
      reloadResourceRows('Attendance');
    } catch (err) {
      backdrop.querySelector('#bulk-error').textContent = err.message;
    }
  });
  document.body.appendChild(backdrop);
}

async function api(path, options = {}) {
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type':'application/json' }), ...(options.headers || {}) };
  const token = localStorage.getItem('attendance_token');
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { ...options, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try { message = (await response.json()).detail || message; } catch {}
    if (response.status === 401 && path !== '/auth/login') {
      localStorage.removeItem('attendance_token');
      localStorage.removeItem('attendance_user');
      user = null;
      navigate('/login');
    }
    throw new Error(message);
  }
  if (options.responseType === 'blob') return response.blob();
  return response.status === 204 ? null : response.json();
}

function route() {
  const p = (location.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
  if (p === 'login') return 'Login';
  const matched = p ? links.find(x => routeSlug(x) === p || x.toLowerCase() === p) || 'Dashboard' : 'Dashboard';
  if (ADMIN_ONLY.has(matched) && user?.role !== 'Admin') return 'Dashboard';
  return matched;
}

function navigate(path) {
  history.pushState({}, '', path);
  render();
}

function frame(content, page) {
  const visibleLinks = links.filter(x => !ADMIN_ONLY.has(x) || user?.role === 'Admin');
  const toggleIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`;
  const logoutIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;
  const fab = page === 'AI HR Assistant' ? '' : `
    <div id="ai-fab-popup" class="ai-fab-popup" hidden role="dialog" aria-label="Quick ask AI HR Assistant">
      <div class="ai-fab-head">
        <div class="ai-fab-title"><span class="ai-avatar ai-avatar-sm">✦</span><strong>AI HR Assistant</strong></div>
        <button type="button" class="quiet-button" data-action="close-ai-popup" aria-label="Close">×</button>
      </div>
      <div class="ai-fab-body">
        <p class="muted">Ask a quick question about attendance, employees, leaves, or departments.</p>
        <div class="ai-fab-chips">
          ${AI_SUGGESTED_QUESTIONS.slice(0, 4).map(q => `<button type="button" class="ai-chip ai-chip-sm" data-fab-prompt="${esc(q)}">${esc(q)}</button>`).join('')}
        </div>
      </div>
      <form id="ai-fab-form" class="ai-fab-form">
        <input id="ai-fab-input" type="text" placeholder="Type your question…" maxlength="2000" autocomplete="off">
        <button type="submit" class="primary">Send →</button>
      </form>
    </div>
    <button type="button" class="ai-fab ai-fab-img" data-action="open-ai" title="Ask AI HR Assistant" aria-label="Ask AI HR Assistant"><img src="/images/ai-chat-icon.png" alt="AI HR Assistant" draggable="false"></button>`;
  const userDropup = `<div class="sidebar-user-wrap"><div id="user-dropup" class="user-dropup" role="menu" hidden><button type="button" role="menuitem" class="user-dropup-item" data-action="view-profile"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg><span>Profile</span></button><button type="button" role="menuitem" class="user-dropup-item" data-action="change-password"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>Change password</span></button><div class="user-dropup-sep"></div><button type="button" role="menuitem" class="user-dropup-item user-dropup-danger" data-action="logout">${logoutIcon}<span>Sign out</span></button></div><button type="button" class="sidebar-user sidebar-user-trigger" data-action="toggle-user-menu" aria-haspopup="menu" aria-expanded="false" title="${esc(user?.name || 'HR User')} (${esc(user?.role || 'HR')})"><div class="avatar">${esc((user?.name || 'HR').split(' ').map(x => x[0]).join('').slice(0, 2))}</div><div class="sidebar-user-meta"><strong>${esc(user?.name || 'HR User')}</strong><small>${esc(user?.role || 'HR')}</small></div></button></div>`;
  return `<div class="shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}${page === 'AI HR Assistant' ? ' page-ai' : ''}${page === 'AI HR Assistant' && aiFullscreen ? ' ai-expanded' : ''}"><aside class="sidebar"><div class="sidebar-top"><div class="brand brand-card" title="MouriTech"><img class="brand-logo-icon" src="/images/mouritech-icon.png" alt="MouriTech"><img class="brand-wordmark-img brand-full" src="/images/mouritech-wordmark.png" alt="MOURI TECH"></div></div><div class="workspace-tag">EMPLOYEE ANALYTICS</div><nav>${visibleLinks.map(n => `<a href="${n === 'Dashboard' ? '/' : '/' + routeSlug(n)}" class="${page === n ? 'active' : ''}" title="${n}" aria-label="${n}">${navIcon(n)}<span class="nav-label">${n}</span></a>`).join('')}</nav>${userDropup}</aside><main class="main"><header class="topbar"><div class="topbar-left"><button type="button" class="sidebar-toggle-btn" data-action="toggle-sidebar" title="Open or close sidebar" aria-label="Toggle sidebar">${toggleIcon}</button><div class="crumb">${page.toUpperCase()}</div></div><div class="top-actions"><button type="button" class="theme-toggle-btn" data-action="toggle-theme" title="${theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}" aria-label="${theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}">${themeIcon(theme === 'dark')}</button><button type="button" class="signout-btn" data-action="logout" title="Sign out and return to login page">${logoutIcon}<span>Sign out</span></button><div class="top-date">${new Intl.DateTimeFormat('en', { weekday:'short', month:'short', day:'numeric' }).format(new Date())}</div></div></header><div class="content">${content}</div></main>${fab}</div>`;
}

function heading(eyebrow, title, desc, action = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="muted">${desc}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ''}</div>`;
}

function simpleTable(columns, rows) {
  return `<div class="table-wrap"><table><thead><tr>${columns.map(c => `<th>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr>${columns.map(([k]) => `<td>${cellHtml(k, r)}</td>`).join('')}</tr>`).join('') : `<tr><td class="empty" colspan="${columns.length}">No records to display</td></tr>`}</tbody></table></div>`;
}

function cellHtml(k, r) {
  if (k === 'is_active') return `<span class="status-pill ${r[k] ? 'active' : 'inactive'}">${r[k] ? 'Active' : 'Inactive'}</span>`;
  if (k === 'status') return `<span class="status-pill ${String(r[k] || '').toLowerCase().replace(/\s+/g, '-')}">${esc(r[k])}</span>`;
  if (k === 'action') return `<span class="status-pill action-pill">${esc(r[k])}</span>`;
  if (k === 'created_at') return esc(fmtTime(r[k]));
  return esc(r[k]);
}

function getSortedRows(rows) {
  if (!sortState.key) return rows;
  const k = sortState.key;
  const factor = sortState.dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = a[k] ?? '';
    const vb = b[k] ?? '';
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
    return String(va).localeCompare(String(vb), undefined, { numeric:true, sensitivity:'base' }) * factor;
  });
}

function rowActionsHtml(name, r) {
  if (name === 'Employees') {
    const writable = canWrite('Employees');
    return `<button class="row-action" data-action="view-emp" data-id="${r.id}">View</button>${writable ? ` <button class="row-action" data-action="edit" data-id="${r.id}">Edit</button> ${r.is_active ? `<button class="row-action danger-text" data-action="deactivate" data-id="${r.id}">Deactivate</button>` : `<button class="row-action" data-action="reactivate" data-id="${r.id}">Reactivate</button>`}` : ''}`;
  }
  if (name === 'Departments') {
    return `<button class="row-action danger-text" data-action="delete-dept" data-id="${r.id}" data-name="${esc(r.name)}">Delete</button>`;
  }
  if (name === 'Attendance') {
    return `<button class="row-action" data-action="edit" data-id="${r.id}">Edit</button>`;
  }
  if (name === 'Leaves') {
    return r.status === 'Pending'
      ? `<button class="row-action approve-text" data-action="review" data-id="${r.id}" data-status="Approved">Approve</button> <button class="row-action danger-text" data-action="review" data-id="${r.id}" data-status="Rejected">Decline</button>`
      : `<span class="muted" style="font-size:11px">Reviewed</span>`;
  }
  if (name === 'Performance') {
    return `<button class="row-action" data-action="edit" data-id="${r.id}">Edit</button>`;
  }
  if (name === 'Users') {
    return `<button class="row-action" data-action="edit" data-id="${r.id}">Edit</button> <button class="row-action" data-action="user-toggle" data-id="${r.id}" data-active="${r.is_active}">${r.is_active ? 'Deactivate' : 'Activate'}</button>`;
  }
  return '';
}

function renderResourceTable(name) {
  const c = config[name];
  const tbody = document.querySelector('#resource-tbody');
  const pager = document.querySelector('#resource-pager');
  if (!tbody || !c) return;
  const sorted = getSortedRows(currentRows);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const slice = sorted.slice(startIdx, startIdx + PAGE_SIZE);
  const colCount = c.columns.length + (currentAllowActions ? 1 : 0);
  if (!slice.length) {
    tbody.innerHTML = `<tr><td class="empty" colspan="${colCount}">No records to display</td></tr>`;
  } else {
    tbody.innerHTML = slice.map(r => `<tr>${c.columns.map(([k]) => `<td>${cellHtml(k, r)}</td>`).join('')}${currentAllowActions ? `<td class="table-actions">${rowActionsHtml(name, r)}</td>` : ''}</tr>`).join('');
  }
  bindRowActions(tbody);
  document.querySelectorAll('th[data-sort]').forEach(th => {
    const active = th.dataset.sort === sortState.key;
    th.classList.toggle('sorted', active);
    const arrow = th.querySelector('.sort-ind');
    if (arrow) arrow.textContent = active ? (sortState.dir === 'asc' ? '▲' : '▼') : '';
  });
  if (pager) {
    if (sorted.length > PAGE_SIZE) {
      pager.innerHTML = `<span class="muted">Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, sorted.length)} of ${sorted.length}</span><div class="pager-btns"><button class="outline" data-page="prev" ${currentPage <= 1 ? 'disabled' : ''}>← Prev</button><span>Page ${currentPage} / ${totalPages}</span><button class="outline" data-page="next" ${currentPage >= totalPages ? 'disabled' : ''}>Next →</button></div>`;
      pager.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => {
        currentPage += btn.dataset.page === 'next' ? 1 : -1;
        renderResourceTable(name);
      }));
    } else {
      pager.innerHTML = sorted.length ? `<span class="muted">${sorted.length} record${sorted.length === 1 ? '' : 's'}</span>` : '';
    }
  }
}

function buildTrendChart(trend) {
  if (!trend?.length) return '<p class="muted chart-empty">No attendance records in this period to plot.</p>';
  const w = 520, h = 160, padL = 28, padR = 12, padT = 14, padB = 26;
  const innerW = w - padL - padR, innerH = h - padT - padB;
  const gap = 4;
  const barW = Math.max(8, Math.min(34, (innerW - gap * (trend.length - 1)) / trend.length));
  const totalBarArea = trend.length * barW + (trend.length - 1) * gap;
  const startX = padL + Math.max(0, (innerW - totalBarArea) / 2);
  const labelEvery = Math.max(1, Math.ceil(trend.length / 7));
  const bars = trend.map((pt, i) => {
    const bh = Math.max(2, (pt.rate / 100) * innerH);
    const x = startX + i * (barW + gap);
    const y = padT + innerH - bh;
    const shortDate = pt.date.slice(5);
    const showLbl = i % labelEvery === 0 || i === trend.length - 1;
    return `<g><title>${pt.date}: ${pt.rate}% (${pt.present}/${pt.total} present/late/half-day)</title><rect class="trend-bg" x="${x.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${innerH}" rx="4" fill="#edf2ee"/><rect class="trend-bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="#1b7f71"/>${showLbl ? `<text class="trend-label" x="${(x + barW / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" fill="#7a857e">${esc(shortDate)}</text>` : ''}</g>`;
  }).join('');
  return `<svg class="trend-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Daily attendance rate chart"><line class="trend-grid" x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#e7ece7" stroke-dasharray="3,3"/><text class="trend-label" x="${padL - 4}" y="${padT + 3}" text-anchor="end" font-size="9" fill="#8d9790">100</text><line class="trend-grid" x1="${padL}" y1="${padT + innerH / 2}" x2="${w - padR}" y2="${padT + innerH / 2}" stroke="#e7ece7" stroke-dasharray="3,3"/><text class="trend-label" x="${padL - 4}" y="${padT + innerH / 2 + 3}" text-anchor="end" font-size="9" fill="#8d9790">50</text><line class="trend-axis" x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#dce3dc"/><text class="trend-label" x="${padL - 4}" y="${padT + innerH + 3}" text-anchor="end" font-size="9" fill="#8d9790">0</text>${bars}</svg>`;
}

function buildStatusStrip(breakdown) {
  if (!breakdown) return '';
  return `<div class="status-strip">${STATUS_ORDER.map(s => `<div class="status-chip status-chip-${s.toLowerCase().replace(/\s+/g, '-')}"><span>${s}</span><strong>${breakdown[s] ?? 0}</strong></div>`).join('')}</div>`;
}

async function dashboard() {
  const d0 = new Date();
  const today = localDateStr(d0);
  const month = localDateStr(new Date(d0.getFullYear(), d0.getMonth(), 1));
  let departments = [];
  try { departments = await api('/departments'); } catch {}
  return frame(`${heading(`PEOPLE OPERATIONS · ${d0.toLocaleDateString(undefined, { month:'long', year:'numeric' }).toUpperCase()}`, `Good morning, ${esc(user?.name?.split(' ')[0] || 'there')} ✳`, 'A live view of your team’s attendance and workforce records.', '<a class="outline link-button" href="/reports">View reports ↗</a>')}
    <section class="dash-toolbar" aria-label="Dashboard filters">
      <div class="dash-presets" role="group" aria-label="Quick date range">
        <button type="button" class="preset-pill" data-range="today">Today</button>
        <button type="button" class="preset-pill" data-range="7d">7D</button>
        <button type="button" class="preset-pill" data-range="14d">14D</button>
        <button type="button" class="preset-pill active" data-range="month">This month</button>
        <button type="button" class="preset-pill" data-range="30d">30D</button>
      </div>
      <div class="dash-controls">
        <div class="filter-field"><span class="filter-label">Date Range</span><div class="date-range-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <input id="start" type="date" value="${month}" aria-label="Start date">
          <span class="range-sep">→</span>
          <input id="end" type="date" value="${today}" aria-label="End date">
        </div></div>
        <div class="filter-field"><span class="filter-label">Department</span><div class="dept-select-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/></svg>
          <select id="department" aria-label="Department filter"><option value="">All departments</option>${departments.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
        </div></div>
        <button type="button" id="dash-reset" class="dash-reset-btn" title="Reset filters">Reset</button>
      </div>
    </section>
    <div id="dash-error" class="error-banner"></div><div id="dash-data"><div class="loading-placeholder">Loading calculated analytics...</div></div>`, 'Dashboard');
}

async function loadDashboard(start, end, department) {
  try {
    const d = await api(`/dashboard?start_date=${start}&end_date=${end}${department ? '&department_id=' + department : ''}`);
    const box = document.querySelector('#dash-data');
    if (!box) return;
    document.querySelector('#dash-error').textContent = '';
    box.innerHTML = `<section class="kpi-grid">${[
      ['Active employees', d.total_employees, 'Current directory'],
      ['Present today', d.present_today, `${d.attendance_rate}% in selected period`],
      ['Attendance entries', d.records, 'For selected period'],
      ['Leave requests', d.pending_leaves, 'Awaiting review']
    ].map(([a, b, c]) => `<article class="kpi-card"><div class="kpi-head">${a}</div><strong>${esc(b)}</strong><small>${esc(c)}</small></article>`).join('')}</section>
    <section class="panel trend-panel"><div class="panel-heading"><div><div class="eyebrow">DAILY TREND</div><h2>Attendance rate by day</h2></div><div class="chart-key"><i></i>Rate (%)<strong>${d.attendance_rate}%</strong></div></div>${buildTrendChart(d.daily_trend)}${buildStatusStrip(d.status_breakdown)}</section>
    <section class="overview-grid"><article class="panel"><div class="eyebrow">DEPARTMENT BREAKDOWN</div><h2>Attendance by team</h2>${(d.by_department || []).map(x => `<div class="dept-row"><div><span>${esc(x.department)}</span><strong>${x.attendance_rate}%</strong></div><div class="progress"><span style="width:${x.attendance_rate}%"></span></div><small>${x.present} check-ins · ${x.employees} people</small></div>`).join('') || '<p class="muted">No department records in this period.</p>'}<p class="muted data-note">${esc(d.rate_definition || 'Rate = present, late and half-day records divided by all recorded entries in the selected period.')}</p></article><article class="panel focus-panel"><div class="eyebrow">WORKFORCE PULSE</div><h2>Records at a glance</h2><p class="muted">Validated records for ${esc(d.range?.start || start)} through ${esc(d.range?.end || end)}.</p><div class="big-rate">${d.attendance_rate}<span>%</span></div><div class="progress"><span style="width:${d.attendance_rate}%"></span></div><div class="focus-stats"><div><strong>${d.total_employees}</strong><span>Active employees</span></div><div><strong>${d.pending_leaves}</strong><span>Pending leave</span></div></div><a class="focus-note" href="/insights">See transparent data summary ↗</a></article></section>
    <section class="panel"><h2>Recent attendance</h2>${simpleTable([['employee','EMPLOYEE'],['department','DEPARTMENT'],['attendance_date','DATE'],['check_in','CHECK-IN'],['status','STATUS']], d.recent_attendance || [])}</section>`;
  } catch (e) {
    const err = document.querySelector('#dash-error');
    if (err) err.textContent = e.message;
  }
}

async function resource(name) {
  const c = config[name];
  const writable = canWrite(name);
  currentAllowActions = name === 'Employees' || (writable && ['Departments','Attendance','Leaves','Performance','Users'].includes(name));
  const canImport = name === 'Attendance' && ['Admin','HR'].includes(user?.role);
  sortState = { key: null, dir: 'asc' };
  currentPage = 1;

  let rows = [], employees = [], departments = [], error = '';
  try { rows = await api(c.endpoint); } catch (e) { error = e.message; }
  currentRows = rows;
  if (['Attendance','Leaves','Performance'].includes(name)) try { employees = await api('/employees?active=true'); } catch {}
  if (['Employees','Attendance'].includes(name)) try { departments = await api('/departments'); } catch {}

  const desc = {
    Employees:'Maintain a clear, up-to-date people directory.',
    Departments:'Manage your organization structure.',
    Attendance:'Record and review daily attendance data.',
    Leaves:'Review employee leave requests and decisions.',
    Performance:'Track agreed review metrics over time.',
    Users:'Manage accounts and their access roles.',
    Audit:'Review recent administrative and data-export events.'
  }[name];
  const singular = name.toLowerCase().replace(/s$/, '');
  const action = [
    name === 'Attendance' && writable ? `<button class="outline" type="button" data-action="bulk-mark">Mark all</button>` : '',
    writable && c.fields && name !== 'Leaves' ? `<button class="primary" data-action="toggle-form">＋ Add ${singular}</button>` : ''
  ].filter(Boolean).join('');
  const fields = c.fields ? c.fields.map(([key, label, type]) => {
    if (type === 'checkbox') {
      return `<label class="checkbox-field"><input name="${key}" type="checkbox" checked><span>${label}</span></label>`;
    }
    const options = type === 'employee' ? employees.map(e => [e.id, `${e.employee_code} · ${e.name}`]) :
      type === 'department' ? departments.map(d => [d.id, d.name]) :
      type === 'status' ? ['Present','Absent','Late','Half day','Leave'].map(x => [x, x]) :
      type === 'role' ? ['HR','Manager','Admin'].map(x => [x, x]) :
      type === 'leave_type' ? ['Annual','Sick','Personal','Unpaid'].map(x => [x, x]) : null;
    const isRequired = !OPTIONAL_FIELDS.has(key);
    return `<label>${label}${options ? `<select name="${key}" ${type === 'employee' ? 'data-searchable="employee"' : ''} ${isRequired ? 'required' : ''}><option value="">Select ${label.toLowerCase()}</option>${options.map(([v, t]) => `<option value="${esc(v)}" ${type === 'status' && v === 'Present' ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : `<input name="${key}" type="${['date','time','number','password'].includes(type) ? type : 'text'}" ${type === 'number' ? 'min="0" max="100" step="any"' : ''} ${type === 'password' ? 'minlength="8"' : ''} ${key === 'review_period' ? 'placeholder="2026-12"' : ''} ${isRequired ? 'required' : ''}>`}</label>`;
  }).join('') : '';

  const calIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const deptIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/></svg>`;
  const searchIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  let filterBar = '';
  if (name === 'Employees') {
    filterBar = `<section class="dash-toolbar page-toolbar" aria-label="Employee filters"><div class="filter-field"><span class="filter-label">Search</span><div class="filter-search-pill">${searchIcon}<input id="search" placeholder="Search name, email or ID…" aria-label="Search employees"></div></div><div class="dash-controls"><div class="filter-field"><span class="filter-label">Department</span><div class="dept-select-pill">${deptIcon}<select id="filter-dept" aria-label="Department filter"><option value="">All departments</option>${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div></div><div class="filter-field"><span class="filter-label">Status</span><div class="dept-select-pill"><select id="filter-active" aria-label="Status filter"><option value="">All statuses</option><option value="true">Active only</option><option value="false">Inactive only</option></select></div></div><button type="button" id="clear-filters" class="dash-reset-btn">Reset</button></div></section>`;
  } else if (name === 'Attendance') {
    filterBar = `<section class="dash-toolbar page-toolbar" aria-label="Attendance filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Employee</span><div class="combo-pill"><select id="filter-emp" data-searchable="employee" aria-label="Employee filter"><option value="">All employees</option>${employees.map(e => `<option value="${e.id}">${esc(e.employee_code)} · ${esc(e.name)}</option>`).join('')}</select></div></div><div class="filter-field"><span class="filter-label">Date Range</span><div class="date-range-pill">${calIcon}<input id="filter-start" type="date" aria-label="Start date"><span class="range-sep">→</span><input id="filter-end" type="date" aria-label="End date"></div></div><div class="filter-field"><span class="filter-label">Department</span><div class="dept-select-pill">${deptIcon}<select id="filter-dept" aria-label="Department filter"><option value="">All departments</option>${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div></div></div><button type="button" id="clear-filters" class="dash-reset-btn">Reset</button></section>`;
  } else if (name === 'Leaves') {
    filterBar = `<section class="dash-toolbar page-toolbar" aria-label="Leave filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Employee</span><div class="combo-pill"><select id="filter-emp" data-searchable="employee" aria-label="Employee filter"><option value="">All employees</option>${employees.map(e => `<option value="${e.id}">${esc(e.employee_code)} · ${esc(e.name)}</option>`).join('')}</select></div></div><div class="filter-field"><span class="filter-label">Status</span><div class="dept-select-pill"><select id="filter-leave-status" aria-label="Leave status filter"><option value="">All statuses</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option></select></div></div></div><div class="dash-controls"><button type="button" id="view-leave-balance" class="outline leave-bal-btn" hidden>View balance</button><button type="button" id="clear-filters" class="dash-reset-btn">Reset</button></div></section>`;
  } else if (name === 'Performance') {
    filterBar = `<section class="dash-toolbar page-toolbar" aria-label="Performance filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Employee</span><div class="combo-pill"><select id="filter-emp" data-searchable="employee" aria-label="Employee filter"><option value="">All employees</option>${employees.map(e => `<option value="${e.id}">${esc(e.employee_code)} · ${esc(e.name)}</option>`).join('')}</select></div></div><div class="filter-field"><span class="filter-label">Period</span><div class="filter-search-pill compact-period">${calIcon}<input id="filter-period" type="text" placeholder="YYYY-MM" aria-label="Review period"></div></div></div><button type="button" id="clear-filters" class="dash-reset-btn">Reset</button></section>`;
  } else if (name === 'Audit') {
    filterBar = `<section class="dash-toolbar page-toolbar" aria-label="Audit filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Action</span><div class="dept-select-pill"><select id="filter-audit-action" aria-label="Audit action filter"><option value="">All actions</option>${['create','bulk_create','update','correct','deactivate','delete','import','review','export','change_password'].map(a => `<option value="${a}">${a}</option>`).join('')}</select></div></div></div><button type="button" id="clear-filters" class="dash-reset-btn">Reset</button></section>`;
  }

  const cols = [...c.columns.map(([key, label]) => [key, label]), ...(currentAllowActions ? [['actions','ACTIONS']] : [])];
  const theadHtml = cols.map(([key, label]) => key === 'actions' ? `<th>${label}</th>` : `<th data-sort="${key}" class="sortable">${label} <span class="sort-ind"></span></th>`).join('');
  const importBar = canImport ? `<div class="upload-row"><label class="upload-box">Browse Excel/CSV<input type="file" id="attendance-file" accept=".xlsx,.xlsm,.csv"></label><div><strong>Import attendance</strong><p class="muted">Columns: employee_code, attendance_date, status, check_in</p></div><button type="button" class="outline" data-action="download-template">Download template</button></div>` : '';

  return frame(`${heading(c.eyebrow, name, desc, action)}${error ? `<div class="error-banner">${esc(error)}</div>` : ''}<div id="resource-alert"></div>${writable && c.fields ? `<div id="resource-modal" class="modal-backdrop" hidden><form id="resource-form" class="modal-card resource-modal-card" role="dialog" aria-modal="true"><div class="panel-heading"><h2 id="resource-form-title">New ${singular}</h2><button type="button" class="quiet-button" data-action="toggle-form" aria-label="Close">×</button></div><div id="resource-form-error" class="error-banner"></div><div class="form-grid">${fields}</div><div class="form-actions"><button type="button" class="outline" data-action="toggle-form">Cancel</button><button class="primary">Save</button></div></form></div>` : ''}${filterBar}${importBar}<section class="panel table-panel"><div class="table-wrap"><table><thead><tr>${theadHtml}</tr></thead><tbody id="resource-tbody"></tbody></table></div><div id="resource-pager" class="pager"></div></section>`, name);
}

async function reports() {
  let departments = [];
  try { departments = await api('/departments'); } catch {}
  const d0 = new Date();
  const today = localDateStr(d0);
  const month = localDateStr(new Date(d0.getFullYear(), d0.getMonth(), 1));
  const types = [
    ['attendance','Attendance','Daily status and check-in records (includes inactive employee history).'],
    ['employees','Employees','Active and inactive directory records.'],
    ['performance','Performance','Human-entered metrics and review periods.']
  ];
  const calIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const deptIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/></svg>`;
  const exportMenuItems = [
    ['pdf', 'PDF', 'Printable document'],
    ['csv', 'CSV', 'Comma-separated values'],
    ['xlsx', 'XLSX', 'Excel workbook']
  ];
  return frame(`${heading('EXPORT CENTER','Reports','Export validated workforce records for authorized HR review.')}<section class="dash-toolbar page-toolbar" aria-label="Report filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Date Range</span><div class="date-range-pill">${calIcon}<input id="rep-start" type="date" value="${month}" aria-label="Start date"><span class="range-sep">→</span><input id="rep-end" type="date" value="${today}" aria-label="End date"></div></div><div class="filter-field"><span class="filter-label">Department</span><div class="dept-select-pill">${deptIcon}<select id="rep-dept" aria-label="Department filter"><option value="">All departments</option>${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div></div></div><button type="button" id="rep-reset" class="dash-reset-btn">Reset</button></section><div class="report-grid">${types.map(([type, title, desc]) => `<article class="panel report-card"><div class="report-icon">⇩</div><h2>${title}</h2><p class="muted">${desc}</p><div class="extract-dd"><button type="button" class="primary extract-btn" data-extract-toggle="${type}" aria-haspopup="menu" aria-expanded="false"><span>Extract</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button><div class="extract-menu" role="menu" hidden>${exportMenuItems.map(([format, label, hint]) => `<button type="button" role="menuitem" class="extract-item" data-action="export" data-type="${type}" data-format="${format}"><strong>${label}</strong><span>${hint}</span></button>`).join('')}</div></div></article>`).join('')}</div><p class="muted data-note">Date range applies to Attendance exports. Department filter applies to Attendance and Employee exports.</p>`, 'Reports');
}

async function insights() {
  let departments = [];
  try { departments = await api('/departments'); } catch {}
  const d0 = new Date();
  const today = localDateStr(d0);
  const month = localDateStr(new Date(d0.getFullYear(), d0.getMonth(), 1));
  const calIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const deptIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/></svg>`;
  return frame(`${heading('VALIDATED DATA, PLAIN LANGUAGE','Insights','A transparent summary of current attendance and leave records.')}<section class="dash-toolbar page-toolbar" aria-label="Insights filters"><div class="dash-controls"><div class="filter-field"><span class="filter-label">Date Range</span><div class="date-range-pill">${calIcon}<input id="ins-start" type="date" value="${month}" aria-label="Start date"><span class="range-sep">→</span><input id="ins-end" type="date" value="${today}" aria-label="End date"></div></div><div class="filter-field"><span class="filter-label">Department</span><div class="dept-select-pill">${deptIcon}<select id="ins-dept" aria-label="Department filter"><option value="">All departments</option>${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></div></div></div><button type="button" id="ins-reset" class="dash-reset-btn">Reset</button></section><div id="ins-body"><div class="loading-placeholder">Loading summary…</div></div>`, 'Insights');
}

async function loadInsights() {
  const start = document.querySelector('#ins-start')?.value || '';
  const end = document.querySelector('#ins-end')?.value || '';
  const dept = document.querySelector('#ins-dept')?.value || '';
  const body = document.querySelector('#ins-body');
  if (!body) return;
  try {
    const q = new URLSearchParams();
    if (start) q.set('start_date', start);
    if (end) q.set('end_date', end);
    if (dept) q.set('department_id', dept);
    const d = await api(`/insights${q.toString() ? '?' + q.toString() : ''}`);
    body.innerHTML = `<section class="panel insight-panel"><div class="insight-mark">✦</div><div><div class="eyebrow">WORKFORCE SUMMARY</div><h2>What the records show</h2>${(d.summary || []).map(x => `<p>${esc(x)}</p>`).join('')}${buildStatusStrip(d.status_breakdown)}<small class="muted">Source: ${esc(d.source || 'Calculated data')}</small><div class="human-note">Summaries describe aggregate records only. They do not score employees or recommend employment actions.</div></div></section>`;
  } catch (e) {
    body.innerHTML = `<div class="error-banner">${esc(e.message)}</div>`;
  }
}

function formatAiText(raw) {
  return esc(raw)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function renderAiMessages() {
  const box = document.querySelector('#ai-messages');
  if (!box) return;
  if (!aiChatHistory.length && !aiSending) {
    box.innerHTML = `<div class="ai-empty"><div class="insight-mark ai-empty-icon">✦</div><h3>Ask anything about your HR &amp; attendance data</h3><p class="muted">Powered by your local Ollama LLM using read-only, validated database summaries. Statistics are calculated by Python/SQL — no data is modified.</p><div class="ai-chip-grid">${AI_SUGGESTED_QUESTIONS.map(q => `<button type="button" class="ai-chip" data-ai-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`;
  } else {
    const items = aiChatHistory.map((m, idx) => {
      if (m.role === 'user') {
        return `<div class="ai-msg ai-msg-user"><div class="ai-bubble">${esc(m.content).replace(/\n/g, '<br>')}</div></div>`;
      }
      if (m.role === 'error') {
        return `<div class="ai-msg ai-msg-assistant"><div class="ai-bubble ai-bubble-error"><strong>Assistant unavailable:</strong> ${esc(m.content)}</div></div>`;
      }
      const isLast = idx === aiChatHistory.length - 1;
      const followUps = isLast && m.follow_ups?.length && !aiSending
        ? `<div class="ai-followups">${m.follow_ups.map(f => `<button type="button" class="ai-chip ai-chip-sm" data-ai-prompt="${esc(f)}">${esc(f)}</button>`).join('')}</div>`
        : '';
      const meta = m.model ? `<div class="ai-meta">${esc(m.model)}${m.sources?.length ? ` · Read-only sources: ${esc(m.sources.join(', '))}` : ''}</div>` : '';
      return `<div class="ai-msg ai-msg-assistant"><div class="ai-avatar">✦</div><div class="ai-msg-col"><div class="ai-bubble">${formatAiText(m.content)}</div>${meta}${followUps}</div></div>`;
    }).join('');
    const typing = aiSending
      ? `<div class="ai-msg ai-msg-assistant"><div class="ai-avatar">✦</div><div class="ai-bubble ai-typing"><span></span><span></span><span></span></div></div>`
      : '';
    box.innerHTML = items + typing;
  }
  box.querySelectorAll('[data-ai-prompt]').forEach(btn => btn.addEventListener('click', () => sendAiPrompt(btn.dataset.aiPrompt)));
  box.scrollTop = box.scrollHeight;
}

async function loadAiStatus() {
  const pill = document.querySelector('#ai-status-pill');
  if (!pill) return;
  try {
    const st = await api('/ai/status');
    pill.className = `status-pill ${st.available ? 'active' : 'pending'}`;
    pill.textContent = st.available ? `Connected · ${st.model}` : `Offline · ${st.model}`;
    pill.title = st.message || '';
  } catch (err) {
    pill.className = 'status-pill inactive';
    pill.textContent = 'Status unavailable';
    pill.title = err.message;
  }
}

async function loadAiChatsFromDb() {
  try {
    aiSavedChats = await api('/ai/chats');
  } catch (err) {
    aiSavedChats = [];
    toast(err.message, 'error');
  }
  renderAiChatList();
}

async function openAiChatFromDb(chatId) {
  if (aiSending) return;
  try {
    const detail = await api(`/ai/chats/${chatId}`);
    aiActiveChatId = detail.id;
    aiChatHistory = (detail.messages || []).map(m => ({ ...m }));
    updateAiHeaderSubtitle(detail.description);
    renderAiChatList();
    renderAiMessages();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function updateAiHeaderSubtitle(description) {
  const sub = document.querySelector('#ai-header-sub');
  if (!sub) return;
  sub.textContent = description
    ? description
    : 'Ask questions about attendance, employees, departments, leaves, and aggregate performance metrics.';
}

function openRenameChatModal(chat) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><h3>Rename chat</h3><p class="muted">Update the saved title and optional description for this conversation.</p><form id="rename-chat-form" class="modal-form"><label>Title<input name="title" type="text" maxlength="120" value="${esc(chat.title)}" required></label><label>Description<textarea name="description" rows="3" maxlength="300" placeholder="Add a short note or topic description…">${esc(chat.description || '')}</textarea></label><div id="rename-chat-err" class="error-message"></div><div class="modal-actions"><button type="button" class="outline" data-modal="cancel">Cancel</button><button class="primary">Save</button></div></form></div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop || e.target.dataset.modal === 'cancel') close();
  });
  backdrop.querySelector('#rename-chat-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') || '').trim();
    const description = String(f.get('description') || '').trim();
    try {
      const updated = await api(`/ai/chats/${chat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description }),
      });
      const idx = aiSavedChats.findIndex(c => c.id === updated.id);
      if (idx >= 0) aiSavedChats[idx] = updated;
      aiSavedChats.sort((a, b) => new Date(b.updated_at || b.updatedAt) - new Date(a.updated_at || a.updatedAt));
      if (aiActiveChatId === updated.id) updateAiHeaderSubtitle(updated.description);
      renderAiChatList();
      close();
      toast('Chat updated');
    } catch (err) {
      backdrop.querySelector('#rename-chat-err').textContent = err.message;
    }
  });
  document.body.appendChild(backdrop);
  backdrop.querySelector('input[name="title"]')?.select();
}

function renderAiChatList() {
  const listEl = document.querySelector('#ai-chat-list');
  if (!listEl) return;
  if (!aiSavedChats.length) {
    listEl.innerHTML = `<div class="ai-history-empty">No saved chats yet. Conversations are saved automatically to the database.</div>`;
    return;
  }
  listEl.innerHTML = aiSavedChats.map(c => {
    const active = c.id === aiActiveChatId ? ' active' : '';
    const count = c.message_count ?? 0;
    const label = fmtTime(c.updated_at);
    const descHtml = c.description ? `<span class="ai-history-desc">${esc(c.description)}</span>` : '';
    return `<div class="ai-history-item${active}" data-chat-id="${esc(c.id)}" title="${esc(c.title)}"><div class="ai-history-meta"><strong>${esc(c.title)}</strong>${descHtml}<small>${count} msg${count === 1 ? '' : 's'} · ${esc(label)}</small></div><div class="ai-history-actions"><button type="button" class="ai-history-edit" data-edit-chat="${esc(c.id)}" title="Rename & edit description" aria-label="Rename chat">✎</button><button type="button" class="ai-history-del" data-del-chat="${esc(c.id)}" title="Delete chat from database" aria-label="Delete chat">×</button></div></div>`;
  }).join('');
  listEl.querySelectorAll('.ai-history-item').forEach(row => {
    row.addEventListener('click', e => {
      if (e.target.closest('[data-del-chat],[data-edit-chat]') || aiSending) return;
      openAiChatFromDb(Number(row.dataset.chatId));
    });
  });
  listEl.querySelectorAll('[data-edit-chat]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const chat = aiSavedChats.find(c => String(c.id) === String(btn.dataset.editChat));
      if (chat) openRenameChatModal(chat);
    });
  });
  listEl.querySelectorAll('[data-del-chat]').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      if (aiSending) return;
      const id = Number(btn.dataset.delChat);
      const chat = aiSavedChats.find(c => c.id === id);
      if (!(await confirmDialog('Delete saved chat?', `Permanently delete "${chat?.title || 'this chat'}" from the database?`, 'Delete', true))) return;
      try {
        await api(`/ai/chats/${id}`, { method: 'DELETE' });
        aiSavedChats = aiSavedChats.filter(c => c.id !== id);
        if (aiActiveChatId === id) {
          aiActiveChatId = null;
          aiChatHistory = [];
          updateAiHeaderSubtitle('');
        }
        renderAiChatList();
        renderAiMessages();
        toast('Chat deleted from database');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

async function sendAiPrompt(text) {
  const message = (text || '').trim();
  if (!message || aiSending) return;
  const input = document.querySelector('#ai-input');
  const sendBtn = document.querySelector('#ai-send');
  const historyPayload = aiChatHistory
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .slice(-10)
    .map(m => ({ role: m.role, content: m.content }));

  aiChatHistory.push({ role: 'user', content: message });
  aiSending = true;
  if (input) input.value = '';
  if (sendBtn) sendBtn.disabled = true;
  renderAiMessages();

  try {
    const res = await api('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        history: historyPayload,
        session_id: aiActiveChatId,
      }),
    });
    aiActiveChatId = res.session_id;
    aiChatHistory.push({
      role: 'assistant',
      content: res.reply,
      model: res.model,
      sources: res.sources || [],
      follow_ups: res.follow_ups || [],
    });
    updateAiHeaderSubtitle(res.description);
    await loadAiChatsFromDb();
  } catch (err) {
    aiChatHistory.push({ role: 'error', content: err.message });
  } finally {
    aiSending = false;
    if (sendBtn) sendBtn.disabled = false;
    renderAiMessages();
    input?.focus();
  }
}

function aiAssistantPage() {
  return frame(`
    <section class="ai-layout">
      <aside class="ai-history-panel" aria-label="Saved chats">
        <button type="button" class="primary ai-new-chat-btn" id="ai-new-chat-btn">＋ New chat</button>
        <div class="ai-history-title">SAVED CHATS</div>
        <div id="ai-chat-list" class="ai-history-list"><div class="ai-history-empty">Loading saved chats…</div></div>
      </aside>
      <div class="ai-shell ai-fullscreen">
        <div class="ai-header">
          <div>
            <h1>AI HR Assistant</h1>
            <p id="ai-header-sub" class="muted">Ask questions about attendance, employees, departments, leaves, and aggregate performance metrics.</p>
          </div>
          <div class="ai-header-actions">
            <span id="ai-status-pill" class="status-pill pending">Checking model…</span>
            <button type="button" class="outline" id="ai-clear-btn" title="Start a clean view without deleting saved chats">New view</button>
            <button type="button" class="outline" id="ai-expand-btn" title="Toggle full screen">${aiFullscreen ? 'Exit full screen' : 'Full screen'}</button>
          </div>
        </div>
        <div id="ai-messages" class="ai-messages"><div class="ai-inner"></div></div>
        <div class="ai-composer-wrap">
          <form id="ai-form" class="ai-composer">
            <textarea id="ai-input" rows="1" placeholder="Ask about active employees, today's attendance, pending leaves…" maxlength="2000"></textarea>
            <button type="submit" id="ai-send" class="primary">Send →</button>
          </form>
          <div class="ai-disclaimer">Read-only assistant powered by local Ollama. Chats are saved in the database until you delete them.</div>
        </div>
      </div>
    </section>`, 'AI HR Assistant');
}

function login() {
  const isDark = theme === 'dark';
  return `<main class="login-page">
    <div class="login-art-glow"></div>
    <section class="login-art">
      <div class="art-orbit"></div>
      <div class="login-hero">
        <div class="login-brand-stacked" aria-label="MouriTech">
          <img class="login-brand-stack-icon" src="/images/mouritech-icon.png" alt="MouriTech">
          <img class="login-brand-stack-wordmark" src="/images/mouritech-wordmark.png" alt="MOURI TECH">
        </div>
        <span class="login-tag">EMPLOYEE ANALYTICS PLATFORM</span>
        <h1>Make every<br>workday count.</h1>
        <p class="login-sub">Attendance tracking, leave balances, human-entered performance metrics, and a private local AI HR Assistant — all in one secure workspace.</p>
        <div class="login-features">
          <div class="login-feat">
            <span class="login-feat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></span>
            <div><strong>Live Attendance &amp; Trends</strong><small>Daily logs, bulk mark &amp; CSV/Excel import</small></div>
          </div>
          <div class="login-feat">
            <span class="login-feat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></span>
            <div><strong>Leave &amp; Balance Tracking</strong><small>Approve requests with instant quota totals</small></div>
          </div>
          <div class="login-feat">
            <span class="login-feat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span>
            <div><strong>Local AI HR Assistant</strong><small>Private Ollama Q&amp;A with saved chat history</small></div>
          </div>
        </div>
      </div>
      <div class="login-foot">© 2026 MouriTech · Read-only transparent analytics</div>
    </section>
    <section class="login-panel">
      <button type="button" class="theme-toggle-btn login-theme-btn" data-action="toggle-theme" title="${isDark ? 'Switch to light mode' : 'Switch to dark mode'}" aria-label="${isDark ? 'Switch to light mode' : 'Switch to dark mode'}">${themeIcon(isDark)}</button>
      <div class="login-card">
        <form id="login-form">
          <div class="eyebrow">WELCOME BACK</div>
          <h2>Sign in to your account</h2>
          <p class="muted">Enter your work credentials to continue.</p>
          <label>Email address
            <div class="login-input-wrap">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
              <input name="email" type="email" value="admin@demo.com" placeholder="you@company.com" autocomplete="username" required>
            </div>
          </label>
          <label>Password
            <div class="login-input-wrap">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <input id="login-pw" name="password" type="password" placeholder="Enter your password" autocomplete="current-password" required>
              <button type="button" id="login-pw-toggle" class="login-pw-btn" title="Show password" aria-label="Show password">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </label>
          <div id="login-error" class="error-message"></div>
          <button type="submit" id="login-submit" class="primary login-submit-btn">Sign in →</button>
        </form>
      </div>
    </section>
  </main>`;
}

async function render() {
  user = getUser();
  const page = route();
  const root = document.querySelector('#root');
  if (page !== 'Login' && !localStorage.getItem('attendance_token')) {
    history.replaceState({}, '', '/login');
    root.innerHTML = login();
    return bind();
  }
  if (page === 'Login') {
    root.innerHTML = login();
    return bind();
  }
  if (page === 'Dashboard') root.innerHTML = await dashboard();
  else if (page === 'Reports') root.innerHTML = await reports();
  else if (page === 'Insights') root.innerHTML = await insights();
  else if (page === 'AI HR Assistant') root.innerHTML = aiAssistantPage();
  else {
    root.innerHTML = await resource(page);
    renderResourceTable(page);
  }
  bind();
  if (page === 'Dashboard') {
    const s = document.querySelector('#start'), e = document.querySelector('#end'), dep = document.querySelector('#department');
    const presets = document.querySelectorAll('.preset-pill');
    const refresh = () => loadDashboard(s.value, e.value, dep.value);
    const setActivePreset = key => presets.forEach(b => b.classList.toggle('active', b.dataset.range === key));
    [s, e].forEach(el => el.addEventListener('change', () => { setActivePreset(''); refresh(); }));
    dep.addEventListener('change', refresh);
    presets.forEach(btn => btn.addEventListener('click', () => {
      const now = new Date();
      const endStr = localDateStr(now);
      let startDate = new Date(now);
      if (btn.dataset.range === '7d') startDate.setDate(now.getDate() - 6);
      else if (btn.dataset.range === '14d') startDate.setDate(now.getDate() - 13);
      else if (btn.dataset.range === '30d') startDate.setDate(now.getDate() - 29);
      else if (btn.dataset.range === 'month') startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      s.value = localDateStr(startDate);
      e.value = endStr;
      setActivePreset(btn.dataset.range);
      refresh();
    }));
    document.querySelector('#dash-reset')?.addEventListener('click', () => {
      const now = new Date();
      s.value = localDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
      e.value = localDateStr(now);
      dep.value = '';
      setActivePreset('month');
      refresh();
    });
    refresh();
  }
  if (page === 'Insights') {
    ['#ins-start','#ins-end','#ins-dept'].forEach(sel => document.querySelector(sel)?.addEventListener('change', loadInsights));
    document.querySelector('#ins-reset')?.addEventListener('click', () => {
      const now = new Date();
      document.querySelector('#ins-start').value = localDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
      document.querySelector('#ins-end').value = localDateStr(now);
      document.querySelector('#ins-dept').value = '';
      loadInsights();
    });
    loadInsights();
  }
  if (page === 'Reports') {
    const closeAllExtract = () => document.querySelectorAll('.extract-dd.open').forEach(dd => {
      dd.classList.remove('open');
      dd.querySelector('.extract-menu').hidden = true;
      dd.querySelector('.extract-btn')?.setAttribute('aria-expanded', 'false');
    });
    document.querySelectorAll('[data-extract-toggle]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const dd = btn.closest('.extract-dd');
      const menu = dd.querySelector('.extract-menu');
      const wasOpen = !menu.hidden;
      closeAllExtract();
      if (!wasOpen) {
        menu.hidden = false;
        dd.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    }));
    document.querySelectorAll('.extract-item').forEach(item => item.addEventListener('click', closeAllExtract));
    if (!document.body.dataset.extractGlobalBound) {
      document.body.dataset.extractGlobalBound = '1';
      document.addEventListener('click', e => {
        if (!e.target.closest('.extract-dd')) closeAllExtract();
      });
    }
    document.querySelector('#rep-reset')?.addEventListener('click', () => {
      const now = new Date();
      document.querySelector('#rep-start').value = localDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
      document.querySelector('#rep-end').value = localDateStr(now);
      document.querySelector('#rep-dept').value = '';
    });
  }
  if (page === 'AI HR Assistant') {
    renderAiMessages();
    loadAiStatus();
    loadAiChatsFromDb();
    document.querySelector('#ai-new-chat-btn')?.addEventListener('click', () => {
      if (aiSending) return;
      aiActiveChatId = null;
      aiChatHistory = [];
      updateAiHeaderSubtitle('');
      renderAiChatList();
      renderAiMessages();
      document.querySelector('#ai-input')?.focus();
    });
    document.querySelector('#ai-clear-btn')?.addEventListener('click', () => {
      if (aiSending) return;
      aiActiveChatId = null;
      aiChatHistory = [];
      updateAiHeaderSubtitle('');
      renderAiChatList();
      renderAiMessages();
      toast('Started a fresh view — saved chats remain in the database');
    });
    document.querySelector('#ai-expand-btn')?.addEventListener('click', e => {
      aiFullscreen = !aiFullscreen;
      document.querySelector('.shell')?.classList.toggle('ai-expanded', aiFullscreen);
      e.currentTarget.textContent = aiFullscreen ? 'Exit full screen' : 'Full screen';
    });
    const aiInput = document.querySelector('#ai-input');
    aiInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendAiPrompt(aiInput.value);
      }
    });
    document.querySelector('#ai-form')?.addEventListener('submit', e => {
      e.preventDefault();
      sendAiPrompt(aiInput?.value || '');
    });
    if (aiPendingPrompt) {
      const queued = aiPendingPrompt;
      aiPendingPrompt = null;
      sendAiPrompt(queued);
    }
  }
}

function resetResourceForm(form) {
  if (!form) return;
  const page = route();
  const singular = page.toLowerCase().replace(/s$/, '');
  delete form.dataset.editId;
  form.reset();
  if (page === 'Users' && form.elements.username) {
    form.elements.username.disabled = false;
    form.elements.password.required = true;
    form.elements.password.placeholder = 'Minimum 8 characters';
  }
  if (page === 'Employees' && form.elements.is_active) {
    form.elements.is_active.checked = true;
  }
  const title = document.querySelector('#resource-form-title');
  if (title) title.textContent = `New ${singular}`;
  form.querySelectorAll('select[data-searchable]').forEach(sel => sel._syncCombo?.());
}

async function reloadResourceRows(page) {
  const q = new URLSearchParams();
  if (page === 'Employees') {
    const s = document.querySelector('#search')?.value.trim();
    const d = document.querySelector('#filter-dept')?.value;
    const a = document.querySelector('#filter-active')?.value;
    if (s) q.set('search', s);
    if (d) q.set('department_id', d);
    if (a) q.set('active', a);
  } else if (page === 'Attendance') {
    const emp = document.querySelector('#filter-emp')?.value;
    const s = document.querySelector('#filter-start')?.value;
    const e = document.querySelector('#filter-end')?.value;
    const d = document.querySelector('#filter-dept')?.value;
    if (emp) q.set('employee_id', emp);
    if (s) q.set('start_date', s);
    if (e) q.set('end_date', e);
    if (d) q.set('department_id', d);
  } else if (page === 'Leaves') {
    const emp = document.querySelector('#filter-emp')?.value;
    const st = document.querySelector('#filter-leave-status')?.value;
    if (emp) q.set('employee_id', emp);
    if (st) q.set('status', st);
  } else if (page === 'Performance') {
    const emp = document.querySelector('#filter-emp')?.value;
    const per = document.querySelector('#filter-period')?.value.trim();
    if (emp) q.set('employee_id', emp);
    if (per) q.set('period', per);
  } else if (page === 'Audit') {
    const act = document.querySelector('#filter-audit-action')?.value;
    if (act) q.set('action', act);
  }
  try {
    currentRows = await api(`${config[page].endpoint}${q.toString() ? '?' + q.toString() : ''}`);
    currentPage = 1;
    renderResourceTable(page);
  } catch (err) {
    const alertBox = document.querySelector('#resource-alert');
    if (alertBox) alertBox.innerHTML = `<div class="error-banner">${esc(err.message)}</div>`;
  }
}

function bindRowActions(scope = document) {
  scope.querySelectorAll('[data-action]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', async () => {
      const a = el.dataset.action;
      const page = route();
      if (a === 'logout') {
        localStorage.removeItem('attendance_token');
        localStorage.removeItem('attendance_user');
        aiChatsOwner = null;
        aiSavedChats = [];
        aiActiveChatId = null;
        aiChatHistory = [];
        user = null;
        navigate('/login');
      }
      if (a === 'toggle-sidebar') {
        sidebarCollapsed = !sidebarCollapsed;
        localStorage.setItem('sidebar_collapsed', sidebarCollapsed ? '1' : '0');
        document.querySelector('.shell')?.classList.toggle('sidebar-collapsed', sidebarCollapsed);
      }
      if (a === 'toggle-theme') {
        applyTheme(theme === 'dark' ? 'light' : 'dark');
      }
      if (a === 'open-ai') {
        if (aiFabDragMoved) { aiFabDragMoved = false; return; }
        const popup = document.querySelector('#ai-fab-popup');
        if (!popup) return navigate('/assistant');
        popup.hidden = !popup.hidden;
        if (!popup.hidden) {
          positionFabPopup(el, popup);
          popup.querySelector('#ai-fab-input')?.focus();
        }
      }
      if (a === 'close-ai-popup') {
        const popup = document.querySelector('#ai-fab-popup');
        if (popup) popup.hidden = true;
      }
      if (a === 'toggle-user-menu') {
        const menu = document.querySelector('#user-dropup');
        if (!menu) return;
        const willOpen = menu.hidden;
        menu.hidden = !willOpen;
        el.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        el.classList.toggle('open', willOpen);
      }
      if (a === 'view-profile') {
        document.querySelector('#user-dropup')?.setAttribute('hidden', '');
        document.querySelector('.sidebar-user-trigger')?.classList.remove('open');
        openProfileModal();
      }
      if (a === 'change-password') {
        document.querySelector('#user-dropup')?.setAttribute('hidden', '');
        document.querySelector('.sidebar-user-trigger')?.classList.remove('open');
        openPasswordModal();
      }
      if (a === 'view-emp') {
        openEmployeeDrawer(el.dataset.id);
      }
      if (a === 'bulk-mark') {
        openBulkAttendanceModal();
      }
      if (a === 'toggle-form') {
        const modal = document.querySelector('#resource-modal');
        const f = document.querySelector('#resource-form');
        if (!modal || !f) return;
        const isOpening = el.closest('.page-heading') && (modal.hidden || Boolean(f.dataset.editId));
        if (isOpening) {
          resetResourceForm(f);
          modal.hidden = false;
          const errBox = document.querySelector('#resource-form-error');
          if (errBox) errBox.innerHTML = '';
          f.querySelector('input:not([type="hidden"]):not(.combo-native), select:not(.combo-native), button.combo-trigger')?.focus();
        } else {
          resetResourceForm(f);
          const errBox = document.querySelector('#resource-form-error');
          if (errBox) errBox.innerHTML = '';
          modal.hidden = true;
        }
      }
      if (a === 'edit') {
        const modal = document.querySelector('#resource-modal');
        const f = document.querySelector('#resource-form');
        const record = currentRows.find(r => String(r.id) === String(el.dataset.id));
        if (!modal || !f || !record) return;
        resetResourceForm(f);
        f.dataset.editId = String(record.id);
        const title = document.querySelector('#resource-form-title');
        if (title) title.textContent = `Edit ${page.toLowerCase().replace(/s$/, '')}`;
        for (const [key, , type] of config[page].fields) {
          const input = f.elements[key];
          if (!input) continue;
          if (type === 'checkbox') input.checked = Boolean(record[key]);
          else if (type === 'password') { input.value = ''; input.required = false; input.placeholder = 'Leave blank to keep current'; }
          else input.value = record[key] ?? '';
        }
        if (page === 'Users' && f.elements.username) f.elements.username.disabled = true;
        f.querySelectorAll('select[data-searchable]').forEach(sel => sel._syncCombo?.());
        const errBox = document.querySelector('#resource-form-error');
        if (errBox) errBox.innerHTML = '';
        modal.hidden = false;
        f.querySelector('input:not([type="hidden"]):not(:disabled):not(.combo-native), select:not(.combo-native), button.combo-trigger')?.focus();
      }
      if (a === 'download-template') {
        try {
          const blob = await api('/attendance/template', { responseType:'blob' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'attendance-import-template.csv';
          link.click();
          URL.revokeObjectURL(link.href);
        } catch (err) { toast(err.message, 'error'); }
      }
      if (a === 'export') {
        const q = new URLSearchParams({ report_type: el.dataset.type, format: el.dataset.format });
        const start = document.querySelector('#rep-start')?.value;
        const end = document.querySelector('#rep-end')?.value;
        const dept = document.querySelector('#rep-dept')?.value;
        if (el.dataset.type === 'attendance') {
          if (start) q.set('start_date', start);
          if (end) q.set('end_date', end);
        }
        if (el.dataset.type !== 'performance' && dept) q.set('department_id', dept);
        try {
          const blob = await api(`/reports/export?${q.toString()}`, { responseType:'blob' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = `${el.dataset.type}-report.${el.dataset.format}`;
          link.click();
          URL.revokeObjectURL(link.href);
          toast(`Exported ${el.dataset.type} (${el.dataset.format.toUpperCase()})`);
        } catch (err) { toast(err.message, 'error'); }
      }
      if (a === 'review') {
        try {
          await api(`/leaves/${el.dataset.id}?status=${el.dataset.status}`, { method:'PATCH' });
          toast(`Leave request ${el.dataset.status.toLowerCase()}`);
          reloadResourceRows('Leaves');
        } catch (err) { toast(err.message, 'error'); }
      }
      if (a === 'deactivate') {
        if (await confirmDialog('Deactivate employee?', 'Their attendance and review history will be retained, and you can reactivate them later.', 'Deactivate', true)) {
          try {
            await api(`/employees/${el.dataset.id}`, { method:'DELETE' });
            toast('Employee deactivated');
            reloadResourceRows('Employees');
          } catch (err) { toast(err.message, 'error'); }
        }
      }
      if (a === 'reactivate') {
        const record = currentRows.find(r => String(r.id) === String(el.dataset.id));
        if (!record) return;
        try {
          await api(`/employees/${el.dataset.id}`, {
            method:'PUT',
            body:JSON.stringify({
              employee_code: record.employee_code,
              name: record.name,
              email: record.email,
              role: record.role,
              department_id: record.department_id,
              hire_date: record.hire_date,
              is_active: true
            })
          });
          toast('Employee reactivated');
          reloadResourceRows('Employees');
        } catch (err) { toast(err.message, 'error'); }
      }
      if (a === 'delete-dept') {
        if (await confirmDialog(`Delete "${el.dataset.name}"?`, 'Only departments with no assigned employees can be deleted.', 'Delete', true)) {
          try {
            await api(`/departments/${el.dataset.id}`, { method:'DELETE' });
            toast('Department deleted');
            reloadResourceRows('Departments');
          } catch (err) { toast(err.message, 'error'); }
        }
      }
      if (a === 'user-toggle') {
        const nextActive = el.dataset.active !== 'true';
        try {
          await api(`/users/${el.dataset.id}`, { method:'PATCH', body:JSON.stringify({ is_active: nextActive }) });
          toast(nextActive ? 'User activated' : 'User deactivated');
          reloadResourceRows('Users');
        } catch (err) { toast(err.message, 'error'); }
      }
    });
  });
}

function enhanceSearchableSelects(scope = document) {
  scope.querySelectorAll('select[data-searchable="employee"]').forEach(sel => {
    if (sel.dataset.comboInit) { sel._syncCombo?.(); return; }
    sel.dataset.comboInit = '1';
    const wrap = document.createElement('div');
    wrap.className = 'combo';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('combo-native');
    sel.tabIndex = -1;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'combo-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = `<span class="combo-text"></span><span class="combo-actions"><span class="combo-clear" title="Clear selection" hidden>×</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></span>`;

    const menu = document.createElement('div');
    menu.className = 'combo-menu';
    menu.hidden = true;
    menu.innerHTML = `<div class="combo-search-wrap"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="text" class="combo-search" placeholder="Search name or ID…" autocomplete="off"></div><ul class="combo-list" role="listbox"></ul>`;

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    const textEl = trigger.querySelector('.combo-text');
    const clearEl = trigger.querySelector('.combo-clear');
    const searchInput = menu.querySelector('.combo-search');
    const listEl = menu.querySelector('.combo-list');
    let activeIdx = -1;
    let filtered = [];

    const allOptions = () => [...sel.options].map(o => ({ value: o.value, label: o.textContent }));

    const syncLabel = () => {
      const selected = sel.selectedOptions[0] || sel.options[0];
      const hasVal = Boolean(sel.value);
      textEl.textContent = selected ? selected.textContent : 'Select employee';
      trigger.classList.toggle('has-value', hasVal);
      clearEl.hidden = !hasVal || sel.required;
    };
    sel._syncCombo = syncLabel;

    const choose = value => {
      if (sel.value !== value) {
        sel.value = value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      syncLabel();
      closeMenu();
      trigger.focus();
    };

    const renderList = () => {
      const q = searchInput.value.trim().toLowerCase();
      filtered = allOptions().filter(o => !q || o.label.toLowerCase().includes(q));
      if (!filtered.length) {
        listEl.innerHTML = `<li class="combo-empty">No matching employees</li>`;
        activeIdx = -1;
        return;
      }
      activeIdx = Math.max(0, filtered.findIndex(o => o.value === sel.value));
      listEl.innerHTML = filtered.map((o, i) =>
        `<li role="option" class="combo-option${o.value === sel.value ? ' selected' : ''}${i === activeIdx ? ' active' : ''}" data-value="${esc(o.value)}" data-idx="${i}">${esc(o.label)}</li>`
      ).join('');
      listEl.querySelectorAll('.combo-option').forEach(li => {
        li.addEventListener('mousedown', e => { e.preventDefault(); choose(li.dataset.value); });
      });
    };

    const highlight = idx => {
      const items = listEl.querySelectorAll('.combo-option');
      if (!items.length) return;
      activeIdx = (idx + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle('active', i === activeIdx));
      items[activeIdx]?.scrollIntoView({ block: 'nearest' });
    };

    const openMenu = () => {
      document.querySelectorAll('.combo-menu:not([hidden])').forEach(m => { if (m !== menu) m.hidden = true; });
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      wrap.classList.add('open');
      searchInput.value = '';
      renderList();
      setTimeout(() => searchInput.focus(), 0);
    };

    const closeMenu = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      wrap.classList.remove('open');
    };

    trigger.addEventListener('click', e => {
      if (e.target.closest('.combo-clear')) {
        e.stopPropagation();
        choose('');
        return;
      }
      if (menu.hidden) openMenu(); else closeMenu();
    });

    searchInput.addEventListener('input', renderList);
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight(activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(activeIdx - 1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[activeIdx]) choose(filtered[activeIdx].value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
        trigger.focus();
      }
    });

    sel.addEventListener('invalid', () => trigger.classList.add('combo-invalid'));
    sel.addEventListener('change', () => { trigger.classList.remove('combo-invalid'); syncLabel(); });

    syncLabel();
  });

  if (!document.body.dataset.comboGlobalBound) {
    document.body.dataset.comboGlobalBound = '1';
    document.addEventListener('click', e => {
      if (!e.target.closest('.combo')) {
        document.querySelectorAll('.combo.open').forEach(w => {
          w.classList.remove('open');
          w.querySelector('.combo-menu').hidden = true;
          w.querySelector('.combo-trigger')?.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }
}

function bind() {
  document.querySelectorAll('a[href]').forEach(a => a.addEventListener('click', e => {
    if (a.origin === location.origin) { e.preventDefault(); navigate(a.getAttribute('href')); }
  }));
  document.querySelector('#login-pw-toggle')?.addEventListener('click', e => {
    const pw = document.querySelector('#login-pw');
    if (!pw) return;
    const showing = pw.type === 'text';
    pw.type = showing ? 'password' : 'text';
    e.currentTarget.title = showing ? 'Show password' : 'Hide password';
    e.currentTarget.setAttribute('aria-label', e.currentTarget.title);
  });
  document.querySelector('#fill-demo-btn')?.addEventListener('click', () => {
    const f = document.querySelector('#login-form');
    if (!f) return;
    f.elements.email.value = 'admin@demo.com';
    f.elements.password.value = 'Demo123!';
    f.elements.password.focus();
  });
  document.querySelector('#login-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const btn = document.querySelector('#login-submit');
    const errEl = document.querySelector('#login-error');
    if (errEl) errEl.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }
    try {
      const r = await api('/auth/login', { method:'POST', body:JSON.stringify({ email:form.get('email'), password:form.get('password') }) });
      localStorage.setItem('attendance_token', r.access_token);
      localStorage.setItem('attendance_user', JSON.stringify(r.user));
      navigate('/');
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
      if (btn) { btn.disabled = false; btn.textContent = 'Sign in →'; }
    }
  });
  bindRowActions();
  enhanceSearchableSelects();
  if (!document.body.dataset.userMenuGlobalBound) {
    document.body.dataset.userMenuGlobalBound = '1';
    document.addEventListener('click', e => {
      if (!e.target.closest('.sidebar-user-wrap')) {
        const m = document.querySelector('#user-dropup');
        const t = document.querySelector('.sidebar-user-trigger');
        if (m && !m.hidden) {
          m.hidden = true;
          t?.classList.remove('open');
          t?.setAttribute('aria-expanded', 'false');
        }
      }
    });
  }
  const launchAiWithPrompt = text => {
    const prompt = String(text || '').trim();
    if (!prompt) return;
    aiActiveChatId = null;
    aiChatHistory = [];
    aiPendingPrompt = prompt;
    const popup = document.querySelector('#ai-fab-popup');
    if (popup) popup.hidden = true;
    navigate('/assistant');
  };
  document.querySelector('#ai-fab-form')?.addEventListener('submit', e => {
    e.preventDefault();
    launchAiWithPrompt(document.querySelector('#ai-fab-input')?.value);
  });
  document.querySelectorAll('[data-fab-prompt]').forEach(btn => {
    btn.addEventListener('click', () => launchAiWithPrompt(btn.dataset.fabPrompt));
  });
  initDraggableFab();
  document.querySelectorAll('th[data-sort]').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.sort;
    sortState = { key: k, dir: sortState.key === k && sortState.dir === 'asc' ? 'desc' : 'asc' };
    renderResourceTable(route());
  }));

  const page = route();
  const debouncedReload = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => reloadResourceRows(page), 200);
  };
  document.querySelector('#search')?.addEventListener('input', debouncedReload);
  document.querySelector('#filter-period')?.addEventListener('input', debouncedReload);
  ['#filter-dept','#filter-active','#filter-start','#filter-end','#filter-leave-status','#filter-emp','#filter-audit-action'].forEach(sel => {
    document.querySelector(sel)?.addEventListener('change', e => {
      reloadResourceRows(page);
      if (page === 'Leaves' && sel === '#filter-emp') {
        const empId = e.target.value;
        const balBtn = document.querySelector('#view-leave-balance');
        if (balBtn) balBtn.hidden = !empId;
        if (empId) openLeaveBalanceModal(empId);
      }
    });
  });
  document.querySelector('#view-leave-balance')?.addEventListener('click', () => {
    const empId = document.querySelector('#filter-emp')?.value;
    if (empId) openLeaveBalanceModal(empId);
  });
  document.querySelector('#clear-filters')?.addEventListener('click', () => {
    ['#search','#filter-start','#filter-end','#filter-dept','#filter-active','#filter-emp','#filter-period','#filter-leave-status','#filter-audit-action'].forEach(sel => {
      const el = document.querySelector(sel);
      if (el) { el.value = ''; el._syncCombo?.(); }
    });
    const balBtn = document.querySelector('#view-leave-balance');
    if (balBtn) balBtn.hidden = true;
    reloadResourceRows(page);
  });

  document.querySelector('#resource-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const body = Object.fromEntries(new FormData(formEl));
    if (formEl.elements.is_active) body.is_active = formEl.elements.is_active.checked;
    for (const k of NULLABLE_FIELDS) {
      if (k in body && body[k] === '') body[k] = null;
    }
    for (const k of ['employee_id','department_id','metric_value']) {
      if (k in body && body[k] !== null && body[k] !== '') body[k] = Number(body[k]);
    }
    const editId = formEl.dataset.editId;
    let url = config[page].endpoint;
    let method = 'POST';
    if (editId) {
      url = `${config[page].endpoint}/${editId}`;
      method = page === 'Users' ? 'PATCH' : 'PUT';
      if (page === 'Users') {
        delete body.username;
        if (!body.password) delete body.password;
      }
      if (page === 'Attendance') method = 'POST';
    }
    const modal = document.querySelector('#resource-modal');
    const errBox = document.querySelector('#resource-form-error');
    const alertBox = document.querySelector('#resource-alert');
    try {
      await api(editId && page === 'Attendance' ? config[page].endpoint : url, {
        method,
        body: JSON.stringify(body)
      });
      toast(editId ? 'Changes saved' : 'Record created');
      resetResourceForm(formEl);
      if (modal) modal.hidden = true;
      if (errBox) errBox.innerHTML = '';
      if (alertBox) alertBox.innerHTML = '';
      await reloadResourceRows(page);
    } catch (err) {
      if (errBox) errBox.innerHTML = esc(err.message);
      else if (alertBox) alertBox.innerHTML = `<div class="error-banner">${esc(err.message)}</div>`;
      else toast(err.message, 'error');
    }
  });

  document.querySelector('#resource-modal')?.addEventListener('click', e => {
    if (e.target.id === 'resource-modal') {
      const f = document.querySelector('#resource-form');
      const errBox = document.querySelector('#resource-form-error');
      resetResourceForm(f);
      if (errBox) errBox.innerHTML = '';
      e.target.hidden = true;
    }
  });

  document.querySelector('#attendance-file')?.addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    const body = new FormData();
    body.append('file', f);
    const alertBox = document.querySelector('#resource-alert');
    try {
      const r = await api('/attendance/import', { method:'POST', body });
      await reloadResourceRows('Attendance');
      if (alertBox) {
        alertBox.innerHTML = r.errors?.length
          ? `<div class="error-banner">Imported ${esc(r.imported)} row(s). ${r.errors.length} row(s) failed:<br>${r.errors.map(err => `Row ${esc(err.row)}: ${esc(err.error)}`).join('<br>')}</div>`
          : `<div class="success-banner">Imported ${esc(r.imported)} row(s) successfully.</div>`;
      }
      toast(r.errors?.length ? `Imported ${r.imported} row(s) with ${r.errors.length} error(s)` : `Imported ${r.imported} row(s)`, r.errors?.length ? 'error' : 'success');
    } catch (err) {
      if (alertBox) alertBox.innerHTML = `<div class="error-banner">${esc(err.message)}</div>`;
      else toast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });
}

window.addEventListener('popstate', render);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.querySelector('.combo.open')) return;
  const fabPopup = document.querySelector('#ai-fab-popup');
  if (fabPopup && !fabPopup.hidden) {
    fabPopup.hidden = true;
    return;
  }
  if (aiFullscreen && route() === 'AI HR Assistant') {
    aiFullscreen = false;
    document.querySelector('.shell')?.classList.remove('ai-expanded');
    const btn = document.querySelector('#ai-expand-btn');
    if (btn) btn.textContent = 'Full screen';
    return;
  }
  const userDropup = document.querySelector('#user-dropup');
  if (userDropup && !userDropup.hidden) {
    userDropup.hidden = true;
    const t = document.querySelector('.sidebar-user-trigger');
    t?.classList.remove('open');
    t?.setAttribute('aria-expanded', 'false');
    return;
  }
  const profModal = document.querySelector('#profile-modal');
  if (profModal) { profModal.remove(); return; }
  const lbModal = document.querySelector('#leave-balance-modal');
  if (lbModal) { lbModal.remove(); return; }
  const modal = document.querySelector('#resource-modal');
  if (modal && !modal.hidden) {
    const f = document.querySelector('#resource-form');
    const errBox = document.querySelector('#resource-form-error');
    resetResourceForm(f);
    if (errBox) errBox.innerHTML = '';
    modal.hidden = true;
  }
});
async function init() {
  if (localStorage.getItem('attendance_token')) {
    try {
      const fresh = await api('/auth/me');
      localStorage.setItem('attendance_user', JSON.stringify(fresh));
      user = fresh;
    } catch {}
    if (localStorage.getItem('attendance_token') && location.pathname !== '/') {
      history.replaceState({}, '', '/');
    }
  }
  render();
}
init();
