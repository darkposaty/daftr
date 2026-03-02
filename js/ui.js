// js/ui.js – Daftr shared UI helpers

import { getSession, logout, WHATSAPP, PHONE } from './auth.js';

// ── Sidebar HTML ──
export function buildSidebar(active) {
  const s = getSession();
  const user = s?.user || '';
  const initial = user.charAt(0).toUpperCase();
  const { daysLeft = 0, warning = false, expired = false } = s || {};

  const subCls = expired ? 'danger' : warning ? 'warn' : 'ok';

  const links = [
    { id:'dashboard', icon:'fa-chart-pie',          label:'لوحة التحكم',        href:'dashboard.html' },
    { id:'products',  icon:'fa-box',                label:'المنتجات',           href:'products.html' },
    { id:'customers', icon:'fa-users',              label:'العملاء',            href:'customers.html' },
    { id:'invoices',  icon:'fa-file-invoice-dollar',label:'الفواتير',           href:'invoices.html' },
    { id:'debts',     icon:'fa-hand-holding-usd',   label:'الديون والمدفوعات', href:'debts.html' },
    { id:'creditors', icon:'fa-arrow-circle-up',    label:'مديونياتي',          href:'creditors.html' },
    { id:'reports',   icon:'fa-chart-bar',          label:'التقارير',           href:'reports.html' },
    { id:'backup',    icon:'fa-database',           label:'النسخ الاحتياطي',   href:'backup.html' },
  ];

  return `
    <div class="sidebar-top">
      <div class="sidebar-logo">D<span>.</span>aftr</div>
      <div class="sidebar-user-tag">
        <div class="sidebar-avatar">${initial}</div>
        <div>
          <div class="sidebar-username">${user}</div>
          <div class="sidebar-role">مستخدم نشط</div>
        </div>
      </div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">القائمة الرئيسية</div>
      ${links.map(l => `
        <a href="${l.href}" class="nav-link ${active === l.id ? 'active' : ''}">
          <i class="fas ${l.icon}"></i>
          <span>${l.label}</span>
        </a>
      `).join('')}
    </nav>
    <div class="sidebar-bottom">
      <div class="sub-info-box ${subCls}">
        <div class="sub-days">${expired ? 'منتهي' : daysLeft}</div>
        <div class="sub-label">${expired ? 'الاشتراك منتهٍ' : warning ? 'يوم متبقي – جدد الآن' : 'يوم متبقي في الاشتراك'}</div>
      </div>
      <button class="btn btn-ghost btn-sm btn-block" onclick="handleLogout()">
        <i class="fas fa-sign-out-alt"></i> تسجيل الخروج
      </button>
    </div>
  `;
}

// ── Expired overlay ──
export function buildExpiredOverlay() {
  return `
    <div class="exp-overlay" id="expiredOverlay">
      <div class="exp-box">
        <div class="exp-icon pulse-anim"><i class="fas fa-lock"></i></div>
        <h2>انتهى الاشتراك</h2>
        <p>لقد انتهت صلاحية اشتراكك. يرجى التجديد للاستمرار في استخدام النظام.</p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <a href="${WHATSAPP}?text=مرحباً، أريد تجديد اشتراكي في Daftr" target="_blank" class="btn btn-primary btn-lg btn-block pulse-anim">
            <i class="fab fa-whatsapp"></i> تجديد الاشتراك عبر واتساب
          </a>
          <button onclick="document.getElementById('expiredOverlay').remove()" class="btn btn-ghost btn-sm btn-block">
            العودة لتسجيل الدخول
          </button>
        </div>
        <p style="margin-top:16px; font-size:0.78rem; color:var(--muted-2)">رقم الدعم: ${PHONE}</p>
      </div>
    </div>
  `;
}

// ── Init app page ──
export function initPage(activeId) {
  window.handleLogout = logout;
  const s = getSession();

  // Sidebar
  const sidebarEl = document.getElementById('sidebar');
  if (sidebarEl) sidebarEl.innerHTML = buildSidebar(activeId);

  // Mobile toggle
  const btn = document.getElementById('mobileMenuBtn');
  const overlay = document.getElementById('sidebarOverlay');
  if (btn) btn.addEventListener('click', () => {
    sidebarEl?.classList.toggle('open');
    overlay?.classList.toggle('show');
  });
  if (overlay) overlay.addEventListener('click', () => {
    sidebarEl?.classList.remove('open');
    overlay.classList.remove('show');
  });

  // Expired overlay – shown but doesn't redirect (blocks UI)
  if (s?.expired) {
    document.body.insertAdjacentHTML('beforeend', buildExpiredOverlay());
  }
}

// ── Formatters ──
export function fDate(d) {
  if (!d) return '–';
  return new Date(d).toLocaleDateString('ar-EG', { year:'numeric', month:'short', day:'numeric' });
}

export function fCurrency(n) {
  const v = parseFloat(n) || 0;
  return v.toLocaleString('ar-EG', { minimumFractionDigits:2, maximumFractionDigits:2 }) + ' ج.م';
}

export function fNum(n) { return (parseFloat(n)||0).toLocaleString('ar-EG'); }

export function today() { return new Date().toISOString().split('T')[0]; }

// ── DOM helpers ──
export function openModal(id)  { document.getElementById(id)?.classList.add('open'); }
export function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

export function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `alert alert-${type}`;
  el.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);z-index:9999;min-width:280px;text-align:center;white-space:nowrap;box-shadow:0 4px 20px rgba(0,0,0,0.5)';
  el.innerHTML = `<i class="fas fa-${type==='success'?'check-circle':type==='error'?'exclamation-circle':'info-circle'}"></i> ${msg}`;
  document.body.appendChild(el);
  setTimeout(() => el.style.opacity = '0', 2500);
  setTimeout(() => el.remove(), 2800);
}

export function loading() {
  return `<div class="loading-wrap"><div class="spinner"></div></div>`;
}

export function empty(icon, msg) {
  return `<div class="empty-state"><i class="fas ${icon}"></i><p>${msg}</p></div>`;
}

// ── Pagination ──
export function paginate(arr, page, per = 25) {
  const total = arr.length;
  const pages = Math.ceil(total / per);
  return { items: arr.slice((page-1)*per, page*per), pages, total };
}

export function paginationHTML(pages, cur, fn) {
  if (pages <= 1) return '';
  let h = '<div class="pagination">';
  if (cur > 1) h += `<button class="pg-btn" onclick="${fn}(${cur-1})"><i class="fas fa-chevron-right"></i></button>`;
  for (let i = 1; i <= pages; i++) {
    if (i===1||i===pages||Math.abs(i-cur)<3)
      h += `<button class="pg-btn ${i===cur?'active':''}" onclick="${fn}(${i})">${i}</button>`;
    else if (Math.abs(i-cur)===3) h += `<span style="color:var(--muted);padding:0 4px">…</span>`;
  }
  if (cur < pages) h += `<button class="pg-btn" onclick="${fn}(${cur+1})"><i class="fas fa-chevron-left"></i></button>`;
  h += '</div>';
  return h;
}

// ── Debt calc helpers ──
export function calcRemaining(debt, allPayments) {
  const paid = allPayments.filter(p => p.debt_id === debt.id).reduce((s,p) => s+(parseFloat(p.amount)||0), 0);
  return Math.max(0, (parseFloat(debt.total_amount)||0) - paid);
}

export function debtStatus(debt, remaining) {
  if (remaining <= 0) return 'paid';
  if (debt.due_date && new Date(debt.due_date) < new Date()) return 'overdue';
  return 'pending';
}

export function statusBadge(status) {
  const map = {
    paid:    ['badge-green',  'fa-check-circle', 'مسدد'],
    overdue: ['badge-red',    'fa-exclamation-circle', 'متأخر'],
    pending: ['badge-orange', 'fa-clock', 'قيد السداد'],
  };
  const [cls, icon, label] = map[status] || map.pending;
  return `<span class="badge ${cls}"><i class="fas ${icon}"></i>${label}</span>`;
}
