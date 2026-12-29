import { supabase, $, $$, esc, money, fmtDate, icon, icons, toast, showError, makeUuid, openPanel, closePanel, uploadFile, state } from './utils.js';
import { openLoginNotice, openAuthModal, requireUser } from './auth.js';
import { pick, t } from './i18n.js';

export function invoiceHtml(v) {
  const row = (l, n) => `<tr><td colspan="3">${l}</td><td>${money(n)}</td></tr>`;
  return `<table class="inv"><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr>${(v.items || []).map(i => `<tr><td>${esc(pick(i, 'name'))}</td><td>${Number(i.qty)}</td><td>${money(i.price)}</td><td>${money(i.price * i.qty)}</td></tr>`).join('')}${row('Subtotal', v.subtotal)}${row('Tax', v.tax_amount)}${row('Discount', v.discount_amount)}${v.delivery_enabled ? row('Delivery Fee', v.delivery_fee) : ''}${v.gate_enabled ? row('Gate Fee', v.gate_fee) : ''}${row('Grand Total', v.total)}</table>`;
}

const cartKey = () => `pssm_cart_${state.user?.id || 'guest'}`;
const wishKey = () => `pssm_wish_${state.user?.id || 'guest'}`;

export const updateCartCount = () => { $('#cartCount').textContent = state.cart.reduce((s, x) => s + Number(x.qty || 0), 0); };
export const saveCart = () => { localStorage.setItem(cartKey(), JSON.stringify(state.cart)); updateCartCount(); };
export const saveWishlist = () => { localStorage.setItem(wishKey(), JSON.stringify([...state.wishlist])); };

export function loadLocalUserData() {
  try {
    state.cart = JSON.parse(localStorage.getItem(cartKey()) || '[]');
    state.wishlist = new Set(JSON.parse(localStorage.getItem(wishKey()) || '[]'));
  } catch { state.cart = []; state.wishlist = new Set(); }
  updateCartCount();
  renderProducts();
}

const detailOverlay = $('#detailOverlay');
export function closeDetailModal() { detailOverlay?.classList.remove('active'); detailOverlay?.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
detailOverlay?.addEventListener('click', e => { if (e.target === detailOverlay) closeDetailModal(); });

export async function openProductDetail(productId) {
  if (!(await requireUser())) return;
  const p = state.products.find(x => String(x.id) === String(productId));
  if (!p) return;
  const imgs = (Array.isArray(p.images) && p.images.length ? p.images : [p.image]).filter(Boolean).slice(0, 5);
  if (!imgs.length) imgs.push('images/product1.jpg');

  $('#detailModalContent').innerHTML = `
    <button class="detail-close" id="detailClose">${icon('x')}</button>
    <img id="detailMainImg" class="detail-main-img" src="${esc(imgs[0])}" alt="${esc(pick(p, 'name'))}">
    <div class="detail-thumbs">${imgs.map((s, i) => `<img src="${esc(s)}" class="${i === 0 ? 'active' : ''}" data-thumb="${i}" alt="">`).join('')}</div>
    <div class="detail-body">
      <span class="product-category">${esc(p.category || 'Mat')}</span>
      <h2>${esc(pick(p, 'name'))}</h2>
      <strong class="product-price">${money(p.price)}</strong>
      <small class="stock-label">${Number(p.stock) > 0 ? `In stock: ${Number(p.stock)}` : 'Out of stock'}</small>
      <p>${esc(pick(p, 'description') || 'Quality mat from PSS Mat Shop.')}</p>
      <button class="panel-primary" data-add="${esc(p.id)}" ${Number(p.stock) === 0 ? 'disabled' : ''}>${icon('shopping-cart')} Add to Cart</button>
    </div>`;
  detailOverlay.classList.add('active');
  detailOverlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  icons();
  $('#detailClose')?.addEventListener('click', closeDetailModal);
  $$('[data-thumb]', detailOverlay).forEach(t => t.addEventListener('click', () => {
    $('#detailMainImg').src = imgs[Number(t.dataset.thumb)];
    $$('[data-thumb]', detailOverlay).forEach(x => x.classList.toggle('active', x === t));
  }));
}

const slides = $$('.slide'), dots = $$('.dot');
let slideIndex = 0, sliderTimer;
function showSlide(i) {
  if (!slides.length) return;
  slideIndex = (i + slides.length) % slides.length;
  slides.forEach((s, n) => s.classList.toggle('active', n === slideIndex));
  dots.forEach((d, n) => d.classList.toggle('active', n === slideIndex));
}
function startSlider() { clearInterval(sliderTimer); sliderTimer = setInterval(() => showSlide(slideIndex + 1), 5000); }
export async function loadHeroAds() {
  const { data, error } = await supabase
    .from('hero_ads')
    .select('slot,image_url,product_id,link_url')
    .order('slot', { ascending: true });
  if (error) {
    console.error('Could not load hero ads:', error);
    return;
  }
  state.heroAds = data || [];
  slides.forEach((slide, i) => {
    const slot = i + 1;
    const ad = state.heroAds.find(item => Number(item.slot) === slot);
    const img = $('img', slide);
    if (ad?.image_url && img) img.src = ad.image_url;
    slide.dataset.productId = ad?.product_id ? String(ad.product_id) : '';
    slide.dataset.adUrl = ad?.link_url || '';
    slide.style.cursor = (ad?.link_url || ad?.product_id) ? 'pointer' : '';
    slide.setAttribute('role', (ad?.link_url || ad?.product_id) ? 'link' : 'img');
    slide.setAttribute('aria-label', `Advertisement ${slot}`);
  });
}

export function applyProductFilters() {
  const q = ($('#searchInput')?.value || '').trim().toLowerCase();
  $('#clearSearch')?.classList.toggle('show', !!q);
  let n = 0;
  $$('.product-card').forEach(c => {
    const ok = (c.dataset.name || '').toLowerCase().includes(q) && (state.activeCategory === 'All' || (c.dataset.category || '').toLowerCase() === state.activeCategory.toLowerCase());
    c.style.display = ok ? '' : 'none';
    if (ok) n++;
  });
  if ($('#noResults')) $('#noResults').style.display = n ? 'none' : 'block';
}

export function renderProducts() {
  const grid = $('#productGrid');
  if (!grid) return;
  grid.innerHTML = [...state.products].filter(p => p.active !== false).sort((a,b) => Number(!!b.is_featured)-Number(!!a.is_featured)).map(p => {
    const cover = (Array.isArray(p.images) && p.images[0]) || p.image || 'images/product1.jpg';
    return `
      <article class="product-card" data-name="${esc(`${p.name} ${p.name_mm || ''}`)}" data-category="${esc(p.category || 'Mat')}">
        <div class="product-image">
          <img src="${esc(cover)}" alt="${esc(pick(p, 'name'))}" loading="lazy">
          <button class="wishlist-btn ${state.wishlist.has(p.id) ? 'liked' : ''}" data-wishlist="${esc(p.id)}">${icon('heart')}</button>
        </div>
        <div class="product-info">
          <span class="product-category">${esc(p.category || 'Mat')}</span>
          <h3>${esc(pick(p, 'name'))}</h3>
          <div class="product-bottom">
            <strong class="product-price">${money(p.price)}</strong>
            <div class="product-actions">
              <button class="detail-btn" data-detail="${esc(p.id)}">Detail</button>
              <button class="add-cart" data-add="${esc(p.id)}" ${Number(p.stock) === 0 ? 'disabled' : ''}>${icon('shopping-cart')}<span>Add</span></button>
            </div>
          </div>
          <small class="stock-label">${Number(p.stock) > 0 ? `In stock: ${Number(p.stock)}` : 'Out of stock'}</small>
        </div>
      </article>`;
  }).join('');
  applyProductFilters();
  icons();
}

export async function loadProducts() {
  const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
  if (data) state.products = data;
  renderProducts();
}

export async function getPaymentSettings() {
  const { data } = await supabase.from('payment_settings').select('*').eq('id', 1).maybeSingle();
  return data || {};
}

async function addToCart(id) {
  if (!(await requireUser())) return;
  const p = state.products.find(x => String(x.id) === String(id));
  if (!p || Number(p.stock) <= 0) { toast('Out of stock.'); return; }
  const found = state.cart.find(x => x.productId === p.id);
  if (found) found.qty = Math.min(Number(p.stock), found.qty + 1);
  else state.cart.push({ productId: p.id, name: p.name, price: Number(p.price), image: (Array.isArray(p.images) && p.images[0]) || p.image || '', qty: 1 });
  saveCart(); toast('Added to cart.');
}

export async function showCart() {
  if (!state.user) { openLoginNotice(); return; }
  const subtotal = state.cart.reduce((s, x) => s + Number(x.price) * Number(x.qty), 0);
  let quote = null, quoteError = '';
  if (state.cart.length) {
    const { data, error } = await supabase.rpc('quote_order', { p_items: state.cart.map(x => ({ productId: x.productId, qty: x.qty })) });
    if (error) quoteError = showError(error); else quote = data;
  }
  const breakdown = quote ? `
    <section class="cart-breakdown">
      <h3>Order total</h3>
      <div><span>Subtotal</span><b>${money(quote.subtotal)}</b></div>
      ${Number(quote.tax_amount) ? `<div><span>Tax</span><b>${money(quote.tax_amount)}</b></div>` : ''}
      ${Number(quote.discount_amount) ? `<div><span>Discount</span><b>−${money(quote.discount_amount)}</b></div>` : ''}
      ${quote.delivery_enabled && Number(quote.delivery_fee) ? `<div><span>Delivery Fee</span><b>${money(quote.delivery_fee)}</b></div>` : ''}
      ${quote.gate_enabled && Number(quote.gate_fee) ? `<div><span>Gate Fee</span><b>${money(quote.gate_fee)}</b></div>` : ''}
      <div class="cart-grand-total"><span>Total</span><strong>${money(quote.total)}</strong></div>
      ${quoteError ? `<p class="form-feedback">${esc(quoteError)}</p>` : ''}
    </section>` : '';
  openPanel(`
    <div class="panel-heading"><span>YOUR BAG</span><h2>Shopping Cart</h2></div>
    ${state.cart.length ? `
      <div class="cart-list">${state.cart.map(x => `<div class="cart-row"><img src="${esc(x.image)}" alt=""><div class="cart-item-info"><b>${esc(pick(state.products.find(p => p.id === x.productId) || x, 'name'))}</b><small>${money(x.price)}</small><div class="qty-control"><button data-qty="${esc(x.productId)}" data-step="-1">−</button><span>${x.qty}</span><button data-qty="${esc(x.productId)}" data-step="1">+</button></div></div><strong>${money(x.price * x.qty)}</strong><button class="cart-remove" data-remove="${esc(x.productId)}" aria-label="Remove">×</button></div>`).join('')}</div>
      ${breakdown}
      <div class="cart-sticky-action"><button class="panel-primary" id="checkoutBtn" ${quote ? '' : 'disabled'}>Checkout · ${quote ? money(quote.total) : money(subtotal)} ${icon('arrow-right')}</button></div>` : `<div class="empty-state"><h3>Your cart is empty</h3></div>`}
  `);
  $$('[data-qty]').forEach(b => b.addEventListener('click', () => {
    const it = state.cart.find(x => x.productId === b.dataset.qty);
    if (!it) return;
    const q = it.qty + Number(b.dataset.step);
    state.cart = q <= 0 ? state.cart.filter(x => x.productId !== b.dataset.qty) : state.cart.map(x => x.productId === b.dataset.qty ? { ...x, qty: Math.min(Math.max(1, Number(state.products.find(p => p.id === x.productId)?.stock ?? 99)), q) } : x);
    saveCart(); showCart();
  }));
  $$('[data-remove]').forEach(b => b.addEventListener('click', () => { state.cart = state.cart.filter(x => x.productId !== b.dataset.remove); saveCart(); showCart(); }));
  $('#checkoutBtn')?.addEventListener('click', showCheckout);
}

export function showWishlist() {
  if (!state.user) { openLoginNotice(); return; }
  const items = state.products.filter(p => state.wishlist.has(p.id));
  openPanel(`<div class="panel-heading"><span>SAVED</span><h2>My Wishlist</h2></div>${items.map(p => `<div class="cart-row"><img src="${esc(p.image)}" alt=""><div class="cart-item-info"><b>${esc(pick(p, 'name'))}</b><small>${money(p.price)}</small></div><button class="panel-small" data-add="${esc(p.id)}">Add</button></div>`).join('') || '<div class="empty-state"><h3>No saved products</h3></div>'}`);
}

export function showCategories() {
  const cats = ['All', ...new Set(state.products.map(p => p.category || 'Mat'))];
  openPanel(`<div class="panel-heading"><span>BROWSE</span><h2>Categories</h2></div><div class="account-actions">${cats.map(c => `<button class="${state.activeCategory === c ? 'panel-primary' : 'panel-secondary'}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>`);
  $$('[data-cat]').forEach(b => b.addEventListener('click', () => { state.activeCategory = b.dataset.cat; applyProductFilters(); closePanel(); }));
}

export async function showCheckout() {
  const pay = await getPaymentSettings();
  const codOk = pay.cod_enabled !== false;
  const onlineOk = pay.online_enabled !== false;
  if (!codOk && !onlineOk) {
    openPanel(`<div class="panel-heading"><span>CHECKOUT</span><h2>Checkout</h2></div><div class="empty-state"><h3>Payment is currently closed</h3><p>Please try again later.</p></div>`);
    return;
  }
  const items = state.cart.map(x => ({ productId: x.productId, qty: x.qty }));
  const { data: quote, error: quoteError } = await supabase.rpc('quote_order', { p_items: items });
  if (quoteError) { toast(showError(quoteError)); return; }
  const defaultMethod = codOk ? 'Cash on Delivery' : 'Mobile Banking';
  openPanel(`
    <div class="panel-heading"><span>FINAL STEP</span><h2>Checkout</h2></div>
    <form id="checkoutForm" class="checkout-form checkout-layout">
      <label>Name<input name="name" required value="${esc(state.user.user_metadata?.full_name || '')}"></label>
      <label>Phone<input name="phone" required placeholder="09xxxxxxxxx"></label>
      <label>Address<textarea name="address" required></textarea></label>
      <label>Notes<textarea name="notes"></textarea></label>
      <label>Payment Method
        <select name="payment" id="paymentMethod">
          ${codOk ? '<option value="Cash on Delivery">COD</option>' : ''}
          ${onlineOk ? `<option value="Mobile Banking">${esc(pay.provider || 'Mobile Payment')}</option>` : ''}
        </select>
      </label>
      <div id="mobilePaymentInfo" style="display:${defaultMethod === 'Mobile Banking' ? 'block' : 'none'};border:1px solid #dce8ee;border-radius:14px;padding:14px">
        <p><b>${esc(pay.provider || 'Mobile Payment')}</b> · ${esc(pay.account_name || '-')}</p>
        <p>${esc(pay.phone || '-')}</p>
        ${pay.qr_url && /^https?:\/\//i.test(pay.qr_url) ? `<img src="${esc(pay.qr_url)}" style="max-width:200px;margin:0 auto 10px;border-radius:10px" alt="QR">` : ''}
        <label>Payment Receipt<input type="file" id="paymentReceipt" accept="image/*"></label>
      </div>
      <section class="checkout-total-card">
        <div class="checkout-total-label">${defaultMethod === 'Mobile Banking' ? 'Amount to Pay' : 'Order Total'}</div>
        <strong id="checkoutGrandTotal">${money(quote.total)}</strong>
        <small>${defaultMethod === 'Mobile Banking' ? 'Please pay this amount using the selected mobile payment method.' : 'Cash on Delivery'}</small>
      </section>
      <p id="checkoutMessage" class="form-feedback"></p>
      <div class="checkout-sticky-action"><button class="panel-primary" type="submit" id="placeOrderBtn">Place Order · ${money(quote.total)}</button></div>
    </form>`);
  $('#paymentMethod').addEventListener('change', e => {
    const mobile = e.target.value === 'Mobile Banking';
    $('#mobilePaymentInfo').style.display = mobile ? 'block' : 'none';
    $('.checkout-total-label').textContent = mobile ? 'Amount to Pay' : 'Order Total';
    $('.checkout-total-card small').textContent = mobile ? 'Please pay this amount using the selected mobile payment method.' : 'Cash on Delivery';
  });
  $('#checkoutForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, btn = $('#placeOrderBtn');
    const fd = new FormData(form), method = String(fd.get('payment')), receipt = $('#paymentReceipt')?.files?.[0];
    btn.disabled = true; btn.textContent = 'Placing Order…';
    try {
      if (method === 'Mobile Banking' && !receipt) throw new Error('Please upload payment receipt.');
      const orderId = makeUuid();
      let receiptUrl = '';
      if (method === 'Mobile Banking') receiptUrl = await uploadFile('payment-receipts', `${state.user.id}/${orderId}/${Date.now()}_${receipt.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`, receipt);
      const { error } = await supabase.rpc('place_order', {
        p_id: orderId, p_items: items, p_name: String(fd.get('name')), p_phone: String(fd.get('phone')),
        p_address: String(fd.get('address')), p_notes: String(fd.get('notes')), p_method: method,
        p_receipt: receiptUrl, p_expected: quote.total
      });
      if (error) throw error;
      state.cart = []; saveCart();
      openPanel(`<div class="success-state"><h2>Order placed!</h2><p>Your invoice has been sent to Notifications.</p><b>${esc(orderId)}</b><button class="panel-primary" id="viewOrdersBtn">My Orders</button></div>`);
      $('#viewOrdersBtn').addEventListener('click', showOrders);
    } catch (err) {
      $('#checkoutMessage').textContent = showError(err); btn.disabled = false; btn.textContent = `Place Order · ${money(quote.total)}`;
    }
  });
}

export async function showOrders() {
  if (!state.user) { openLoginNotice(); return; }
  const { data } = await supabase.from('orders').select('*').eq('user_id', state.user.id).order('created_at', { ascending: false });
  openPanel(`
    <div class="panel-heading"><span>HISTORY</span><h2>My Orders</h2></div>
    ${(data || []).map(o => {
      const canCancel = ['Pending', 'Not Accepted'].includes(o.status);
      return `
        <article class="order-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b>#${esc(o.id.slice(-8))}</b>
            <span class="order-status">${esc(o.status)}</span>
          </div>
          <small>${esc(fmtDate(o.created_at))} · Delivery: ${o.delivery_added ? 'Added' : 'Pending'}</small>
          <p>${(o.items || []).map(i => `${esc(pick(i, 'name'))} × ${i.qty}`).join(', ')}</p>
          ${o.invoice ? `<details><summary>Invoice</summary>${invoiceHtml(o.invoice)}</details>` : ''}
          ${o.cancel_reason ? `<small style="color:#c04d4d">Cancel reason: ${esc(pick(o, 'cancel_reason'))}</small>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${money(o.total)}</strong>
            ${canCancel
              ? `<button class="panel-small danger-text" data-cust-cancel="${esc(o.id)}">Cancel Order</button>`
              : `<small style="color:#718590">${o.status === 'Accepted' ? 'Accepted (Cannot cancel)' : ''}</small>`}
          </div>
        </article>`;
    }).join('') || '<div class="empty-state">No orders yet.</div>'}`);

  $$('[data-cust-cancel]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm(t('Cancel this order?'))) return;
    const { error } = await supabase.from('orders').update({
      status: 'Cancelled', cancelled_by: 'customer', updated_at: new Date().toISOString()
    }).eq('id', b.dataset.custCancel).in('status', ['Pending', 'Not Accepted']);
    toast(error ? showError(error) : 'Order cancelled.');
    showOrders();
  }));
}

export function showAccount(onOpenAdmin) {
  if (!state.user) { openAuthModal(); return; }
  openPanel(`
    <div class="panel-heading"><span>ACCOUNT</span><h2>My Account</h2></div>
    <div class="account-card">
      <h3>${esc(state.user.user_metadata?.full_name || 'Customer')}</h3>
      <p>${esc(state.user.email || '')}</p>
      <div class="account-actions">
        <button class="panel-secondary" id="accOrders">My Orders</button>
        <button class="panel-secondary" id="accWish">Wishlist</button>
        ${state.isAdmin ? '<button class="panel-secondary" id="accAdmin">Admin Dashboard</button>' : ''}
        <button class="panel-danger" id="accLogout">Sign Out</button>
      </div>
    </div>`);
  $('#accOrders').addEventListener('click', showOrders);
  $('#accWish').addEventListener('click', showWishlist);
  $('#accAdmin')?.addEventListener('click', onOpenAdmin);
  $('#accLogout').addEventListener('click', async () => { await supabase.auth.signOut(); closePanel(); });
}

export function initShopEvents() {
  $('#nextBtn')?.addEventListener('click', () => { showSlide(slideIndex + 1); startSlider(); });
  $('#prevBtn')?.addEventListener('click', () => { showSlide(slideIndex - 1); startSlider(); });
  dots.forEach(d => d.addEventListener('click', () => { showSlide(Number(d.dataset.slide)); startSlider(); }));
  slides.forEach(s => s.addEventListener('click', async e => { if (e.target.closest('.slider-btn')) return; if (s.dataset.productId) { await openProductDetail(s.dataset.productId); return; } if (s.dataset.adUrl && /^https?:\/\//i.test(s.dataset.adUrl)) window.open(s.dataset.adUrl, '_blank', 'noopener,noreferrer'); }));
  showSlide(0); startSlider();

  $('#searchInput')?.addEventListener('input', applyProductFilters);
  $('#clearSearch')?.addEventListener('click', () => { $('#searchInput').value = ''; applyProductFilters(); });
  $('#viewAllBtn')?.addEventListener('click', () => { state.activeCategory = 'All'; $('#searchInput').value = ''; applyProductFilters(); $('#shop')?.scrollIntoView({ behavior: 'smooth' }); });
  $('#cartBtn')?.addEventListener('click', showCart);

  document.addEventListener('click', async e => {
    const d = e.target.closest('[data-detail]'); if (d) { e.preventDefault(); await openProductDetail(d.dataset.detail); return; }
    const a = e.target.closest('[data-add]'); if (a) { e.preventDefault(); await addToCart(a.dataset.add); return; }
    const w = e.target.closest('[data-wishlist]');
    if (w) {
      e.preventDefault();
      if (!(await requireUser())) return;
      state.wishlist.has(w.dataset.wishlist) ? state.wishlist.delete(w.dataset.wishlist) : state.wishlist.add(w.dataset.wishlist);
      saveWishlist(); renderProducts();
    }
  });
}