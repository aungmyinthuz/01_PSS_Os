export const supabase = window.supabaseClient;
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const money = n => `${Number(n || 0).toLocaleString('en-US')} MMK`;
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
export const icon = n => `<i data-lucide="${n}"></i>`;
export const icons = () => window.lucide?.createIcons();
export const fmtDate = iso => iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'Recently';

let toastTimer;
export function toast(msg) {
  const el = $('#toast'), m = $('#toastMessage');
  if (!el || !m) return;
  m.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

export function showError(e) {
  console.error(e);
  const msg = e?.message || String(e);
  if (/Invalid login credentials/i.test(msg)) return 'Email or password is incorrect.';
  if (/already registered/i.test(msg)) return 'This email is already registered.';
  if (/row-level security|permission denied/i.test(msg)) return 'Permission denied. Check Supabase RLS policies.';
  return msg;
}

export function makeUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function openPanel(html) {
  $('#shopPanelContent').innerHTML = html;
  $('#shopOverlay').classList.add('active');
  $('#shopOverlay').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  icons();
}

export function closePanel() {
  $('#shopOverlay').classList.remove('active');
  $('#shopOverlay').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

export async function uploadFile(bucket, path, file) {
  // Client-side guard for accidental non-image/oversized uploads.
  // Supabase Storage policies must enforce the same limits server-side.
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const maxBytes = 5 * 1024 * 1024;
  if (!(file instanceof File)) throw new Error('Please choose an image file.');
  if (!allowedTypes.has(file.type)) throw new Error('Only JPG, PNG, WEBP, or GIF images are allowed.');
  if (file.size <= 0 || file.size > maxBytes) throw new Error('Image size must be between 1 byte and 5 MB.');
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600', upsert: true, contentType: file.type });
  if (error) throw error;
  return data.path;
}

export function publicUrl(bucket, path) {
  return supabase.storage.from(bucket).getPublicUrl(path)?.data?.publicUrl || '';
}

export const state = {
  user: null,
  isAdmin: false,
  isOwner: false,
  products: [],
  heroAds: [],
  cart: [],
  wishlist: new Set(),
  notifications: [],
  activeCategory: 'All',
  adminTab: 'orders',
  orderStatusFilter: 'all',
  orderMethodFilter: 'all',
  orderPayFilter: 'all',
  orderSearchQuery: ''
};