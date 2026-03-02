// js/auth.js – Daftr Authentication
// Supports: expiry_date column (YYYY-MM-DD) OR subscription_days
// Passwords: plain text OR SHA-256 hash (auto-detected)

const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1MTsTVMXHE_Ejb6CyvOkwiIkcAp8bfrzaBzyVaQ2831U/export?format=csv';
const WA_NUMBER = '201026244623';

async function sha256(msg) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}

function isHash(s) { return /^[a-f0-9]{64}$/i.test(s.trim()); }

function parseCSV(csv) {
  const lines = csv.trim().split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g,'').trim().toLowerCase());
  return lines.slice(1).map(line => {
    const vals = [];
    let cur = '', inQ = false;
    for (const ch of line) {
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { vals.push(cur.trim().replace(/^"|"$/g,'')); cur = ''; }
      else { cur += ch; }
    }
    vals.push(cur.trim().replace(/^"|"$/g,''));
    const obj = {};
    headers.forEach((h, i) => obj[h] = (vals[i] || '').trim());
    return obj;
  });
}

// ── Parse expiry date safely as LOCAL time (avoids UTC offset bugs) ──
// Handles: "2025-04-30", "2025-4-1", "2025/4/1"
function parseLocalDate(str) {
  const raw = str.trim().replace(/\//g, '-');
  const parts = raw.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999);
  return isNaN(d.getTime()) ? null : d;
}

export async function loginUser(username, password) {
  try {
    const res = await fetch(SHEET_URL + '&cb=' + Date.now());
    if (!res.ok) throw new Error('تعذر الاتصال بالخادم');
    const users = parseCSV(await res.text());

    const user = users.find(u => (u.username||'').toLowerCase() === username.toLowerCase().trim());
    if (!user) return { ok: false, msg: 'اسم المستخدم غير موجود' };

    // ── Password check ──
    const stored = (user.password_hash || user.password || '').trim();
    const match = isHash(stored)
      ? (await sha256(password)) === stored
      : password === stored;
    if (!match) return { ok: false, msg: 'كلمة المرور غير صحيحة' };

    // ── Active check ──
    const active = (user.active || '').toLowerCase().trim();
    if (!['true','1','yes','نعم'].includes(active))
      return { ok: false, msg: 'الحساب غير مفعل – تواصل مع الدعم' };

    // ── Expiry check ──
    // Priority: expiry_date column → then subscription_days
    let expiryDate;

    if (user.expiry_date && user.expiry_date.trim()) {
      expiryDate = parseLocalDate(user.expiry_date);
      if (!expiryDate) return { ok: false, msg: 'تاريخ الانتهاء غير صالح – تواصل مع الدعم' };
    } else if (user.subscription_days && parseInt(user.subscription_days) > 0) {
      expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + parseInt(user.subscription_days));
      expiryDate.setHours(23, 59, 59, 999);
    } else {
      return { ok: false, msg: 'لا يوجد اشتراك نشط – تواصل معنا للتجديد' };
    }

    if (new Date() > expiryDate)
      return { ok: false, msg: 'انتهى الاشتراك – يرجى التجديد عبر واتساب' };

    // ── Store session ──
    localStorage.setItem('df_user',   username);
    localStorage.setItem('df_expiry', expiryDate.toISOString());

    return { ok: true, msg: 'تم تسجيل الدخول بنجاح' };
  } catch (e) {
    return { ok: false, msg: 'خطأ في الاتصال: ' + e.message };
  }
}

export function getSession() {
  const user   = localStorage.getItem('df_user');
  const expiry = localStorage.getItem('df_expiry');
  if (!user || !expiry) return null;

  const exp = new Date(expiry);
  if (isNaN(exp.getTime())) return null;

  const now = new Date();
  const msLeft = exp - now;
  const daysLeft = Math.ceil(msLeft / 86400000);

  return {
    user,
    expiry: exp,
    daysLeft,
    expired: daysLeft <= 0,
    warning: daysLeft > 0 && daysLeft <= 7,
  };
}

export function isLoggedIn() {
  const s = getSession();
  return s !== null && !s.expired;
}

export function logout() {
  localStorage.removeItem('df_user');
  localStorage.removeItem('df_expiry');
  window.location.href = '../login.html';
}

export function logoutFromRoot() {
  localStorage.removeItem('df_user');
  localStorage.removeItem('df_expiry');
  window.location.href = 'login.html';
}

export function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = '../login.html';
    return false;
  }
  return true;
}

export const WHATSAPP = `https://wa.me/${WA_NUMBER}`;
export const PHONE    = '01026244623';
