import { supabase, $, $$, esc, money, fmtDate, icon, openPanel, state } from './utils.js';
import { t } from './i18n.js';
import { openLoginNotice } from './auth.js';

const sideMenu = $('#sideMenu'), menuOverlay = $('#menuOverlay');
export const openMenu = () => { sideMenu?.classList.add('open'); menuOverlay?.classList.add('active'); document.body.style.overflow = 'hidden'; };
export const closeSideMenu = () => { sideMenu?.classList.remove('open'); menuOverlay?.classList.remove('active'); document.body.style.overflow = ''; };

export function updateNotiBadge() {
  const unread = state.notifications.filter(n => !Boolean(n.is_read)).length;
  const countText = unread > 99 ? '99+' : String(unread);
  ['#notiCount', '#menuNotiCount'].forEach(selector => {
    const badge = $(selector);
    if (!badge) return;
    badge.textContent = countText;
    badge.style.display = unread > 0 ? 'flex' : 'none';
    badge.setAttribute('aria-label', `${unread} unread notifications`);
  });
}

export async function loadNotifications() {
  if (!state.user) { state.notifications = []; updateNotiBadge(); return; }
  const currentUserId = state.user.id;
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', currentUserId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    console.error('Could not load notifications:', error);
    return;
  }
  // Ignore a late response if the account changed while the request was running.
  if (state.user?.id !== currentUserId) return;
  state.notifications = data || [];
  updateNotiBadge();
}

/**
 * Subscribe only to the signed-in user's notification rows.
 * Requires public.notifications to be included in supabase_realtime.
 */
let notificationsChannel = null;
export async function subscribeToNotifications() {
  if (notificationsChannel) {
    await supabase.removeChannel(notificationsChannel);
    notificationsChannel = null;
  }
  if (!state.user) return;

  const userId = state.user.id;
  notificationsChannel = supabase
    .channel(`pss-notifications-${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'notifications',
      filter: `user_id=eq.${userId}`
    }, async () => {
      if (state.user?.id === userId) await loadNotifications();
    })
    .subscribe(status => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn('Notification realtime unavailable; badge will refresh when notifications are opened or account changes.');
      }
    });
}

export function buildVoucher(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = Number(order.subtotal ?? items.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0));
  const taxRate = Number(order.tax_rate ?? 0);
  const tax = Number(order.tax_amount ?? 0);
  const discount = Number(order.discount_amount ?? 0);
  const total = Number(order.total ?? Math.max(0, subtotal + tax - discount));
  const shortId = String(order.id || '').slice(-8).toUpperCase();

  return {
    order_id: order.id,
    reference: `PSS-${shortId}`,
    invoice_no: `INV-${shortId}`,
    voucher_no: `VCH-${shortId}`,
    customer_name: order.customer_name || 'Customer',
    phone: order.phone || '-',
    address: order.address || '-',
    payment_method: order.payment_method || 'Cash on Delivery',
    payment_status: '',
    status: order.status || 'Accepted',
    delivery_added: Boolean(order.delivery_added),
    delivery_fee: Number(order.delivery_fee || 0), gate_fee: Number(order.gate_fee || 0),
    items,
    subtotal,
    tax_rate: taxRate,
    tax,
    discount,
    total,
    issued_at: new Date().toISOString()
  };
}

function renderVoucherHtml(v) {
  if (!v?.voucher_no) return '';
  const items = Array.isArray(v.items) ? v.items : [];
  const subtotal = Number(v.subtotal ?? items.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0));
  const tax = Number(v.tax ?? 0);
  const discount = Number(v.discount ?? 0);
  const total = Number(v.total ?? Math.max(0, subtotal + tax - discount));

  return `
    <div class="voucher-box">
      <div class="voucher-top">
        <div class="voucher-brand">
          <strong>PSS Mat Shop</strong>
          <span>Pyae Sone Soe Mat Shop · Official Invoice Voucher</span>
        </div>
        <div style="text-align:right">
          <b>INVOICE</b><br>
          <small>${esc(v.invoice_no || v.voucher_no)}</small>
        </div>
      </div>

      <div class="voucher-parties">
        <div class="voucher-kv">
          <div><span>Name</span><strong>${esc(v.customer_name || '-')}</strong></div>
          <div><span>Phone</span><span>${esc(v.phone || '-')}</span></div>
          <div><span>Address</span><span>${esc(v.address || '-')}</span></div>
        </div>
        <div class="voucher-kv">
          <div><span>Reference</span><span>${esc(v.reference || v.voucher_no)}</span></div>
          <div><span>Date</span><span>${esc(fmtDate(v.issued_at))}</span></div>
          <div><span>Payment</span><span>${esc(v.payment_method === 'Cash on Delivery' ? 'COD' : (v.payment_method || '-'))}</span></div>
        </div>
      </div>

      <table class="voucher-table">
        <thead>
          <tr>
            <th>Service / Product</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(i => {
            const qty = Number(i.qty || 1);
            const price = Number(i.price || 0);
            return `
              <tr>
                <td>${esc(i.name)}</td>
                <td class="num">${qty}</td>
                <td class="num">${money(price)}</td>
                <td class="num">${money(qty * price)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <div class="voucher-summary">
        <div class="voucher-row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div class="voucher-row"><span>Tax (${Number(v.tax_rate || 0)}%)</span><span>${money(tax)}</span></div>
        <div class="voucher-row"><span>Discount</span><span>${money(discount)}</span></div>
        ${Number(v.delivery_fee || 0) ? `<div class="voucher-row"><span>Delivery Fee</span><span>${money(v.delivery_fee)}</span></div>` : ''}
        ${Number(v.gate_fee || 0) ? `<div class="voucher-row"><span>Gate Fee</span><span>${money(v.gate_fee)}</span></div>` : ''}
        <div class="voucher-row"><span>Total Amount</span><span>${money(total)}</span></div>
      </div>

      <div class="voucher-footer-note">
        Status: <strong>${esc(v.status || 'Accepted')}</strong> · Delivery: <strong>${v.delivery_added ? 'Added' : 'Pending'}</strong>.
      </div>
    </div>
  `;
}

export async function showNotifications() {
  if (!state.user) { openLoginNotice(); return; }
  await loadNotifications();
  openPanel(`
    <div class="panel-heading"><span>ALERTS & VOUCHERS</span><h2>Notifications</h2></div>
    <div class="admin-actions" style="margin-bottom:14px">
      <button class="panel-secondary" id="markAllRead">Mark all read</button>
      <button class="panel-danger" id="clearAllNoti">Clear all</button>
    </div>
    ${state.notifications.map(n => `
      <article class="noti-card ${n.is_read ? '' : 'unread'}">
        <div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(n.title)}</b><span class="order-status">${esc(n.type)}</span></div>
        <small>${esc(fmtDate(n.created_at))}</small>
        <p style="font-size:13px;color:#4c6471">${esc(n.message)}</p>
        ${n.type === 'voucher' ? renderVoucherHtml(n.voucher) : ''}
        <div style="display:flex;gap:8px;justify-content:flex-end">
          ${n.type === 'voucher' ? `<button class="panel-small" data-print-vch="${esc(n.id)}">Print Voucher</button>` : ''}
          ${!n.is_read ? `<button class="panel-small" data-read-noti="${esc(n.id)}">Mark read</button>` : ''}
        </div>
      </article>`).join('') || `<div class="empty-state">${icon('bell')}<h3>No notifications yet</h3></div>`}
  `);

  $('#markAllRead')?.addEventListener('click', async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', state.user.id);
    await loadNotifications(); showNotifications();
  });
  $('#clearAllNoti')?.addEventListener('click', async () => {
    if (!confirm(t('Delete all notifications?'))) return;
    await supabase.from('notifications').delete().eq('user_id', state.user.id);
    await loadNotifications(); showNotifications();
  });
  $$('[data-read-noti]').forEach(b => b.addEventListener('click', async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', b.dataset.readNoti);
    await loadNotifications(); showNotifications();
  }));
  $$('[data-print-vch]').forEach(b => b.addEventListener('click', () => {
    const v = state.notifications.find(x => x.id === b.dataset.printVch)?.voucher;
    if (!v) return;
    const w = window.open('', '_blank', 'width=720,height=860');
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html><html><head><title>${esc(v.invoice_no || v.voucher_no || 'Invoice')}</title>
      <style>
        body{font-family:Inter,Arial,sans-serif;padding:28px;color:#17212b;max-width:720px;margin:0 auto}
        .voucher-top{display:flex;justify-content:space-between;border-bottom:2px solid #2b6f91;padding-bottom:12px;margin-bottom:14px}
        .voucher-parties{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}
        .voucher-kv{border:1px solid #dce8ee;border-radius:8px}
        .voucher-kv div,.voucher-row{display:flex;justify-content:space-between;padding:7px 10px;border-bottom:1px solid #eef5f8;font-size:13px}
        table{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:13px}
        th,td{border:1px solid #dce8ee;padding:8px 10px;text-align:left}
        th{background:#f2f9fc}
        .num{text-align:right}
        .voucher-summary{margin-left:auto;width:300px;border:1px solid #dce8ee;border-radius:8px}
        .voucher-summary .voucher-row:last-child{background:#f2f9fc;font-weight:700;border-bottom:none}
        .voucher-footer-note{margin-top:14px;font-size:12px;color:#5d707b}
      </style></head>
      <body>${renderVoucherHtml(v)}<script>window.print();</script></body></html>
    `);
    w.document.close();
  }));
}

export function initMenu(handlers) {
  $('#menuBtn')?.addEventListener('click', openMenu);
  $('#closeMenu')?.addEventListener('click', closeSideMenu);
  menuOverlay?.addEventListener('click', closeSideMenu);
  $$('.menu-item').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href');
    closeSideMenu();
    if (handlers[h]) { e.preventDefault(); handlers[h](); }
  }));
}