import { supabase, $, $$, esc, money, fmtDate, toast, showError, openPanel, uploadFile, publicUrl, state } from './utils.js';
import { loadProducts, loadHeroAds, getPaymentSettings, invoiceHtml } from './shop.js';

const DEFAULT_TIERS = [
  { min_amount: 100000, discount: 0 },
  { min_amount: 0, discount: 0 },
  { min_amount: 0, discount: 0 },
  { min_amount: 0, discount: 0 },
  { min_amount: 0, discount: 0 }
];

export async function getInvoiceSettings() {
  const { data, error } = await supabase
    .from('invoice_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    console.error('Invoice settings error:', error);
    toast(showError(error));
  }

  const tiers = Array.isArray(data?.discount_tiers)
    ? data.discount_tiers.slice(0, 5)
    : DEFAULT_TIERS.map(t => ({ ...t }));

  while (tiers.length < 5) {
    tiers.push({ min_amount: 0, discount: 0 });
  }

  return {
    tax_rate: Number(data?.tax_rate ?? 0),
    delivery_fee: Number(data?.delivery_fee ?? 0),
    gate_fee: Number(data?.gate_fee ?? 0),
    delivery_enabled: data?.delivery_enabled === true,
    gate_enabled: data?.gate_enabled === true,
    discount_tiers: tiers.map(t => ({
      min_amount: Math.max(0, Number(t?.min_amount ?? 0)),
      discount: Math.max(0, Number(t?.discount ?? 0))
    }))
  };
}

export async function showAdmin() {
  if (!state.isAdmin) {
    toast('Admin access required.');
    return;
  }

  openPanel(`
    <div class="panel-heading">
      <span>MANAGEMENT</span>
      <h2>Admin Dashboard</h2>
    </div>

    <div class="admin-actions">
      <button class="${state.adminTab === 'orders' ? 'panel-primary' : 'panel-secondary'}" data-tab="orders">Orders</button>

      <button class="${state.adminTab === 'invoice' ? 'panel-primary' : 'panel-secondary'}" data-tab="invoice">Invoice</button>

      <button class="${state.adminTab === 'products' ? 'panel-primary' : 'panel-secondary'}" data-tab="products">Products</button>

      <button class="${state.adminTab === 'ads' ? 'panel-primary' : 'panel-secondary'}" data-tab="ads">Ads</button>

      <button class="${state.adminTab === 'payment' ? 'panel-primary' : 'panel-secondary'}" data-tab="payment">Payment</button>
      <button class="${state.adminTab === 'reports' ? 'panel-primary' : 'panel-secondary'}" data-tab="reports">Sales Reports</button>
      <button class="${state.adminTab === 'backup' ? 'panel-primary' : 'panel-secondary'}" data-tab="backup">Backup</button>
      ${state.isOwner ? `<button class="${state.adminTab === 'owner' ? 'panel-primary' : 'panel-secondary'}" data-tab="owner">Owner Settings</button>` : ''}
    </div>

 <div id="adminContent" translate="no">Loading…</div>
  `);

  $$('[data-tab]').forEach(button => {
    button.addEventListener('click', () => {
      state.adminTab = button.dataset.tab;
      showAdmin();
    });
  });

  await renderAdminTab();
}

async function notify(order, type, title, message) {
  if (!order?.user_id) return;
  const { error } = await supabase.from('notifications').insert({ user_id: order.user_id, order_id: order.id, type, title, message, voucher: {}, is_read: false });
  if (error) console.error('Notification error:', error);
}

async function renderAdminTab() {
  const box = $('#adminContent');

  if (!box) return;

  // =====================================================
  // INVOICE SETTINGS
  // =====================================================

  if (state.adminTab === 'invoice') {
    const inv = await getInvoiceSettings();

    box.innerHTML = `
      <form id="invoiceForm" class="checkout-form">

        <label>
          Tax (% of order amount)

          <input
            name="taxRate"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value="${esc(inv.tax_rate)}"
            required
          >
        </label>

        ${[['delivery_fee', 'Delivery Fee', 'delivery_enabled'], ['gate_fee', 'Gate Fee', 'gate_enabled']].map(([k, l, ck]) => `<label>Default ${l} (MMK)<input name="${k}" type="number" min="0" value="${inv[k]}" required></label><label class="check-line"><input type="checkbox" name="${ck}" ${inv[ck] ? 'checked' : ''}> Include ${l} in checkout total</label>`).join('')}

        <div class="admin-order">

          <b>Discount Tiers (5 Rules)</b>

          <small>
            Order amount ≥ Min Amount ဖြစ်ရင်
            Discount (MMK) လျှော့ပေးမယ်
          </small>

          ${inv.discount_tiers.map((tier, index) => `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">

              <label style="font-size:11px">
                Rule ${index + 1} Min Amount (MMK)

                <input
                  type="number"
                  min="0"
                  name="min_${index}"
                  value="${Number(tier.min_amount || 0)}"
                  required
                >
              </label>

              <label style="font-size:11px">
                Rule ${index + 1} Discount (MMK)

                <input
                  type="number"
                  min="0"
                  name="disc_${index}"
                  value="${Number(tier.discount || 0)}"
                  required
                >
              </label>

            </div>
          `).join('')}

        </div>

        <button class="panel-primary" type="submit">
          Save Invoice Settings
        </button>

      </form>
    `;

    $('#invoiceForm').addEventListener('submit', async e => {
      e.preventDefault();

      const form = e.currentTarget;
      const fd = new FormData(form);

      const tax_rate = Number(fd.get('taxRate'));

      if (
        !Number.isFinite(tax_rate) ||
        tax_rate < 0 ||
        tax_rate > 100
      ) {
        toast('Tax rate must be between 0 and 100.');
        return;
      }

      const discount_tiers = DEFAULT_TIERS.map((_, index) => {
        const minAmount = Number(
          fd.get(`min_${index}`)
        );

        const discount = Number(
          fd.get(`disc_${index}`)
        );

        return {
          min_amount: Math.max(0, minAmount),
          discount: Math.max(0, discount)
        };
      });

      if (
        discount_tiers.some(
          tier =>
            !Number.isFinite(tier.min_amount) ||
            !Number.isFinite(tier.discount)
        )
      ) {
        toast('Please enter valid discount amounts.');
        return;
      }

      const saveButton = form.querySelector(
        'button[type="submit"]'
      );

      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';

      try {
        // UPDATE EXISTING INVOICE SETTINGS
        const { error } = await supabase
          .from('invoice_settings')
          .update({
            tax_rate,
            discount_tiers,
            delivery_fee: Math.max(0, Number(fd.get('delivery_fee'))),
            gate_fee: Math.max(0, Number(fd.get('gate_fee'))),
            delivery_enabled: fd.get('delivery_enabled') === 'on',
            gate_enabled: fd.get('gate_enabled') === 'on',
            updated_at: new Date().toISOString()
          })
          .eq('id', 1);

        if (error) {
          toast(showError(error));
          return;
        }

        toast('Invoice settings saved successfully.');

        await renderAdminTab();

      } catch (error) {
        console.error('Invoice save error:', error);
        toast(showError(error));

      } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Save Invoice Settings';
      }
    });

    return;
  }

  // =====================================================
  // PAYMENT SETTINGS
  // =====================================================

  if (state.adminTab === 'payment') {
    const pay = await getPaymentSettings();

    box.innerHTML = `
      <form id="payForm" class="checkout-form">

        <label class="check-line">
          <input
            type="checkbox"
            name="codEnabled"
            ${pay.cod_enabled !== false ? 'checked' : ''}
          >
          Allow Cash on Delivery (COD)
        </label>

        <label class="check-line">
          <input
            type="checkbox"
            name="onlineEnabled"
            ${pay.online_enabled !== false ? 'checked' : ''}
          >
          Allow Mobile Banking (Online Pay)
        </label>

        <label>
          Provider
          <input
            name="provider"
            value="${esc(pay.provider || 'KBZPay / WavePay')}"
          >
        </label>

        <label>
          Account Name
          <input
            name="accountName"
            value="${esc(pay.account_name || '')}"
          >
        </label>

        <label>
          Phone
          <input
            name="phone"
            value="${esc(pay.phone || '')}"
          >
        </label>

        <label>
          Upload QR
          <input
            type="file"
            id="qrFile"
            accept="image/*"
          >
        </label>

        ${pay.qr_url ? `
          <img
            src="${esc(pay.qr_url)}"
            style="max-width:160px;border-radius:10px"
            alt="QR"
          >
        ` : ''}

        <button class="panel-primary" type="submit">
          Save Payment
        </button>

      </form>
    `;

    $('#payForm').addEventListener('submit', async e => {
      e.preventDefault();

      const fd = new FormData(e.currentTarget);
      const file = $('#qrFile')?.files?.[0];

      const qr_url = file
        ? publicUrl(
            'payment-qr',
            await uploadFile(
              'payment-qr',
              `${state.user.id}/qr_${Date.now()}`,
              file
            )
          )
        : (pay.qr_url || '');

      const { error } = await supabase
        .from('payment_settings')
        .upsert({
          id: 1,
          cod_enabled: fd.get('codEnabled') === 'on',
          online_enabled: fd.get('onlineEnabled') === 'on',
          provider: fd.get('provider'),
          account_name: fd.get('accountName'),
          phone: fd.get('phone'),
          qr_url,
          updated_at: new Date().toISOString()
        });

      if (error) {
        toast(showError(error));
      } else {
        toast('Saved.');
        renderAdminTab();
      }
    });

    return;
  }

  // =====================================================
  // ADS SETTINGS
  // =====================================================

  if (state.adminTab === 'ads') {
    await Promise.all([loadHeroAds(), loadProducts()]);

    box.innerHTML = `
      <button
        class="panel-primary"
        id="saveAdsBtn"
        style="margin-bottom:14px"
      >
        Save All Ads
      </button>

      ${[1, 2, 3, 4, 5].map(slot => {
        const ad =
          state.heroAds.find(item => item.slot === slot) || {};

        return `
          <div class="admin-order" data-ad-slot="${slot}">

            <b>Ad Slot ${slot}</b>

            ${ad.image_url ? `
              <img
                src="${esc(ad.image_url)}"
                style="max-height:110px;object-fit:cover;border-radius:10px"
                alt="Advertisement ${slot}"
              >
            ` : ''}

            <label>
              Upload Image
              <input
                type="file"
                class="ad-file"
                accept="image/*"
              >
            </label>

            <label>
              Link Product (takes priority over External Link)

              <select class="ad-product">
                <option value="">-- No link --</option>

                ${state.products.map(product => `
                  <option
                    value="${esc(product.id)}"
                    ${String(ad.product_id || '') === String(product.id) ? 'selected' : ''}
                  >
                    ${esc(product.name)}
                  </option>
                `).join('')}

              </select>
            </label>
            <label>External Link (Google Maps / TikTok / Website)<input class="ad-link" type="url" placeholder="https://..." value="${esc(ad.link_url || '')}"></label>

          </div>
        `;
      }).join('')}
    `;

    $('#saveAdsBtn').addEventListener('click', async () => {
      const button = $('#saveAdsBtn');

      button.disabled = true;

      try {
        for (const card of $$('[data-ad-slot]')) {
          const slot = Number(card.dataset.adSlot);

          const existing =
            state.heroAds.find(item => item.slot === slot) || {};

          const file = $('.ad-file', card)?.files?.[0];

          // Keep the current image when no new file was selected.
          // product_id is UUID: send NULL, never an empty string, when unlinked.
          let image_url = existing.image_url || `images/ad${slot}.jpg`;
          if (file) {
            const uploadedPath = await uploadFile(
              'ad-images',
              `${state.user.id}/ad${slot}_${Date.now()}.${file.name.split('.').pop().toLowerCase()}`,
              file
            );
            image_url = publicUrl('ad-images', uploadedPath);
            if (!image_url) throw new Error('Image uploaded but its public URL could not be created. Check the ad-images bucket visibility.');
          }

          const productValue = $('.ad-product', card)?.value?.trim() || null;
          const linkValue = $('.ad-link', card)?.value?.trim() || ''; // NOT NULL column: use empty string when no external link
          if (linkValue && !/^https?:\/\//i.test(linkValue)) {
            throw new Error(`Ad Slot ${slot}: external link must start with https:// or http://`);
          }

          const payload = {
            slot,
            image_url,
            product_id: productValue,
            link_url: linkValue,
            updated_at: new Date().toISOString()
          };

          const { error } = await supabase
            .from('hero_ads')
            .upsert(payload, { onConflict: 'slot' });

          if (error) throw new Error(`Ad Slot ${slot}: ${error.message}`);
        }

        await loadHeroAds();

        toast('Ads updated.');

        renderAdminTab();

      } catch (error) {
        toast(showError(error));

      } finally {
        button.disabled = false;
      }
    });

    return;
  }

  // =====================================================
  // PRODUCTS
  // =====================================================

  if (state.adminTab === 'products') {
    box.innerHTML = `
      <button
        class="panel-primary"
        id="newProdBtn"
        style="margin-bottom:14px"
      >
        Add Product
      </button>

      ${state.products.map(product => `
        <div class="admin-row">

          <span>
            <b>${esc(product.name)}</b>
            <small>
              ${money(product.price)} · stock ${product.stock}
            </small>
            <label class="check-line"><input type="checkbox" data-featured="${esc(product.id)}" ${product.is_featured ? 'checked' : ''}> Feature on Home (max 4)</label>
          </span>

          <button
            class="panel-small"
            data-edit="${esc(product.id)}"
          >
            Edit
          </button>

          <button
            class="panel-small danger-text"
            data-del-prod="${esc(product.id)}"
          >
            Delete
          </button>

        </div>
      `).join('')}
    `;

    $('#newProdBtn').addEventListener(
      'click',
      () => productEditor()
    );

    $$('[data-edit]').forEach(button => {
      button.addEventListener('click', () => {
        productEditor(
          state.products.find(
            product => product.id === button.dataset.edit
          )
        );
      });
    });

    $$('[data-featured]').forEach(input => input.addEventListener('change', async () => {
      const id = input.dataset.featured;
      if (input.checked && state.products.filter(p => p.is_featured && String(p.id) !== String(id)).length >= 4) {
        input.checked = false; toast('Only 4 featured products are allowed.'); return;
      }
      const { error } = await supabase.from('products').update({ is_featured: input.checked }).eq('id', id);
      if (error) { input.checked = !input.checked; toast(showError(error)); return; }
      const item = state.products.find(p => String(p.id) === String(id)); if (item) item.is_featured = input.checked;
      await loadProducts(); toast('Featured products updated.');
    }));

    $$('[data-del-prod]').forEach(button => {
      button.addEventListener('click', async () => {
        if (!confirm('Delete product?')) return;

        const { error } = await supabase
          .from('products')
          .delete()
          .eq('id', button.dataset.delProd);

        if (error) {
          toast(showError(error));
          return;
        }

        await loadProducts();

        renderAdminTab();
      });
    });

    return;
  }

  if (state.adminTab === 'reports') {
    const { data: rows = [], error } = await supabase.from('orders').select('id,created_at,total,status,payment_status').order('created_at', { ascending: false }).limit(5000);
    if (error) { toast(showError(error)); return; }
    const now = new Date(); const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthRows = rows.filter(o => new Date(o.created_at) >= start);
    const sum = list => list.reduce((a,o) => a + Number(o.total || 0), 0);
    box.innerHTML = `<div class="admin-order"><h3>Sales Summary</h3><p>This month orders: <b>${monthRows.length}</b></p><p>This month sales: <b>${money(sum(monthRows.filter(o => o.status === 'Accepted')))}</b></p><p>All orders loaded: <b>${rows.length}</b></p><p>Accepted: <b>${rows.filter(o=>o.status==='Accepted').length}</b> · Pending: <b>${rows.filter(o=>['Pending','Not Accepted'].includes(o.status)).length}</b> · Cancelled: <b>${rows.filter(o=>o.status==='Cancelled').length}</b></p><button class="panel-secondary" id="exportSalesCsv">Export Sales CSV</button></div>`;
    $('#exportSalesCsv').addEventListener('click', () => {
      const csv = ['order_id,date,total,status,payment_status', ...rows.map(o => [o.id,o.created_at,o.total,o.status,o.payment_status].map(v => `"${String(v ?? '').replaceAll('\"','\"\"')}"`).join(','))].join('\n');
      const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download='pss-sales-report.csv'; a.click(); URL.revokeObjectURL(url);
    }); return;
  }

  if (state.adminTab === 'backup') {
    box.innerHTML = `<div class="admin-order"><h3>Manual Backup</h3><p>Export essential shop data to a JSON file. Store it somewhere private and secure.</p><button class="panel-primary" id="makeBackup">Download Backup</button><p class="form-feedback" id="backupStatus"></p></div>`;
    $('#makeBackup').addEventListener('click', async () => {
      const btn=$('#makeBackup'), status=$('#backupStatus'); btn.disabled=true;
      try {
        const names=['products','orders','invoice_settings','payment_settings','hero_ads','notifications','admin_users']; const backup={format:'PSS-MAT-SHOP-BACKUP',version:1,created_at:new Date().toISOString(),tables:{}};
        for (const name of names) { const {data,error}=await supabase.from(name).select('*').limit(10000); if(error) throw error; backup.tables[name]=data||[]; }
        const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'})); const a=document.createElement('a'); a.href=url; a.download=`pss-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url); status.textContent='Backup downloaded. Keep this file private.';
      } catch(err) { status.textContent=showError(err); } finally { btn.disabled=false; }
    }); return;
  }

  if (state.adminTab === 'owner') {
    if (!state.isOwner) { toast('Owner access required.'); return; }
    const [{data: admins, error: adminErr}, {data: privacy, error: privacyErr}] = await Promise.all([
      supabase.rpc('owner_list_admins'), supabase.from('privacy_settings').select('*').eq('id',1).maybeSingle()
    ]);
    if (adminErr || privacyErr) { toast(showError(adminErr || privacyErr)); return; }
    box.innerHTML = `<div class="admin-order"><h3>Admin Management</h3><form id="addAdminForm" class="checkout-form"><label>Admin Email<input type="email" name="email" required placeholder="admin@example.com"></label><button class="panel-primary">Appoint Admin</button></form>${(admins||[]).map(a=>`<div class="admin-row"><span><b>${esc(a.email)}</b><small>${esc(a.role)} · ${esc(fmtDate(a.created_at))}</small></span>${a.role==='owner'?'':`<button class="panel-danger" data-remove-admin="${esc(a.user_id)}">Remove</button>`}</div>`).join('')}</div><div class="admin-order"><h3>Customer Data Retention</h3><p>Customer contact details and payment receipt files are automatically removed 10 days after an order is created. Order totals/items remain anonymized for sales history. Supabase Auth login accounts are not deleted.</p><label class="check-line"><input type="checkbox" id="purgeEnabled" ${privacy?.auto_purge_enabled ? 'checked' : ''}> Enable automatic 10-day customer-data deletion</label><button class="panel-primary" id="savePurge">Save Privacy Setting</button><p class="form-feedback" id="privacyStatus"></p></div>`;
    $('#addAdminForm').addEventListener('submit', async e=>{e.preventDefault();const email=new FormData(e.currentTarget).get('email');const {error}=await supabase.rpc('owner_add_admin_by_email',{p_email:email});if(error)toast(showError(error));else{toast('Admin appointed.');renderAdminTab();}});
    $$('[data-remove-admin]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('Remove this admin?'))return;const {error}=await supabase.rpc('owner_remove_admin',{p_user_id:b.dataset.removeAdmin});if(error)toast(showError(error));else{toast('Admin removed.');renderAdminTab();}}));
    $('#savePurge').addEventListener('click',async()=>{const enabled=$('#purgeEnabled').checked;const {error}=await supabase.rpc('owner_set_auto_purge',{p_enabled:enabled});$('#privacyStatus').textContent=error?showError(error):'Privacy setting saved.';});
    return;
  }

  // =====================================================
  // ORDERS
  // =====================================================

  const {
    data: orders = [],
    error: orderError
  } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (orderError) {
    toast(showError(orderError));
    return;
  }

  const filtered = orders.filter(order => {
    if (
      state.orderSearchQuery &&
      !String(order.id || '')
        .toLowerCase()
        .includes(state.orderSearchQuery.toLowerCase())
    ) {
      return false;
    }

    if (
      state.orderStatusFilter === 'pending' &&
      !['Pending', 'Not Accepted'].includes(order.status)
    ) {
      return false;
    }

    if (
      state.orderStatusFilter === 'confirmed' &&
      order.status !== 'Accepted'
    ) {
      return false;
    }

    if (
      state.orderStatusFilter === 'cancelled' &&
      order.status !== 'Cancelled'
    ) {
      return false;
    }

    if (
      state.orderMethodFilter !== 'all' &&
      order.payment_method !== state.orderMethodFilter
    ) {
      return false;
    }

    if (
      state.orderPayFilter === 'paid' &&
      order.payment_status !== 'Received'
    ) {
      return false;
    }

    if (
      state.orderPayFilter === 'unpaid' &&
      order.payment_status === 'Received'
    ) {
      return false;
    }

    return true;
  });

  box.innerHTML = `
    <div class="checkout-form" style="margin-bottom:14px">

      <input
        id="fOrderId"
        placeholder="Search by Order ID..."
        value="${esc(state.orderSearchQuery)}"
      >

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">

        <select id="fStatus">
          <option value="all">All Status</option>

          <option
            value="pending"
            ${state.orderStatusFilter === 'pending' ? 'selected' : ''}
          >
            Not Accepted / Pending
          </option>

          <option
            value="confirmed"
            ${state.orderStatusFilter === 'confirmed' ? 'selected' : ''}
          >
            Accepted
          </option>

          <option
            value="cancelled"
            ${state.orderStatusFilter === 'cancelled' ? 'selected' : ''}
          >
            Cancelled
          </option>
        </select>

        <select id="fMethod">
          <option value="all">All Methods</option>

          <option
            value="Mobile Banking"
            ${state.orderMethodFilter === 'Mobile Banking' ? 'selected' : ''}
          >
            Mobile Banking
          </option>

          <option
            value="Cash on Delivery"
            ${state.orderMethodFilter === 'Cash on Delivery' ? 'selected' : ''}
          >
            COD
          </option>
        </select>

      </div>

      <select id="fPay">
        <option value="all">All Payments</option>

        <option
          value="paid"
          ${state.orderPayFilter === 'paid' ? 'selected' : ''}
        >
          Received
        </option>

        <option
          value="unpaid"
          ${state.orderPayFilter === 'unpaid' ? 'selected' : ''}
        >
          Not Received
        </option>
      </select>

    </div>

    ${filtered.map(order => {
      const curStatus =
        ['Accepted', 'Not Accepted'].includes(order.status)
          ? order.status
          : 'Not Accepted';

      const curPay =
        order.payment_status === 'Received'
          ? 'Received'
          : 'Not Received';

      return `
        <div class="admin-order">

          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">

            <b>
              ${esc(order.customer_name)}
              · ${money(order.total)}
              (${esc(order.status)})
            </b>

            <span class="order-status">
              ${order.delivery_added ? 'Delivery Added' : 'No Delivery'}
            </span>

          </div>

          <small>
            Order ID: ${esc(order.id)}
            · ${esc(fmtDate(order.created_at))}
          </small>

          <small>
            ${esc(order.payment_method)}
            · ${esc(curPay)}
          </small>

          ${order.cancel_reason ? `
            <small style="color:#c04d4d">
              Cancel Note: ${esc(order.cancel_reason)}
            </small>
          ` : ''}

          <div class="order-item-details">
            ${(order.items || []).map(item =>
              `${esc(item.name)} × ${item.qty}`
            ).join(', ')}
          </div>

          ${order.invoice ? `<details><summary>Invoice</summary>${invoiceHtml(order.invoice)}</details>` : ''}

          ${order.receipt_url ? `
            <button
              class="panel-small"
              data-receipt="${esc(order.id)}"
            >
              View Receipt
            </button>
          ` : ''}

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">

            <select data-ord-st="${esc(order.id)}" ${['Accepted', 'Cancelled'].includes(order.status) ? 'disabled' : ''}>
              ${order.status === 'Cancelled' ? '<option selected>Cancelled</option>' : ''}

              <option
                value="Accepted"
                ${curStatus === 'Accepted' ? 'selected' : ''}
              >
                Accepted
              </option>

              <option
                value="Not Accepted"
                ${curStatus === 'Not Accepted' ? 'selected' : ''}
              >
                Not Accepted
              </option>

            </select>

            <select data-pay-st="${esc(order.id)}">

              <option
                value="Received"
                ${curPay === 'Received' ? 'selected' : ''}
              >
                Received
              </option>

              <option
                value="Not Received"
                ${curPay === 'Not Received' ? 'selected' : ''}
              >
                Not Received
              </option>

            </select>

          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">

            <button
              class="panel-secondary"
              data-add-deli="${esc(order.id)}"
            >
              ${order.delivery_added ? 'Delivery Added ✓' : 'Add Delivery'}
            </button>

            <button
              class="panel-danger"
              data-admin-cancel="${esc(order.id)}"
            >
              Cancel Order
            </button>

          </div>

          <button
            class="panel-small danger-text"
            data-del-ord="${esc(order.id)}"
          >
            Delete Order
          </button>

        </div>
      `;
    }).join('') || '<p>No orders.</p>'}
  `;

  // Order filters

  $('#fOrderId').addEventListener('input', e => {
    state.orderSearchQuery = e.target.value.trim();
    renderAdminTab();
  });

  $('#fStatus').addEventListener('change', e => {
    state.orderStatusFilter = e.target.value;
    renderAdminTab();
  });

  $('#fMethod').addEventListener('change', e => {
    state.orderMethodFilter = e.target.value;
    renderAdminTab();
  });

  $('#fPay').addEventListener('change', e => {
    state.orderPayFilter = e.target.value;
    renderAdminTab();
  });

  // View receipt

  $$('[data-receipt]').forEach(button => {
    button.addEventListener('click', async () => {
      const order = orders.find(
        item => item.id === button.dataset.receipt
      );

      if (!order?.receipt_url) return;

      const { data, error } = await supabase
        .storage
        .from('payment-receipts')
        .createSignedUrl(order.receipt_url, 300);

      if (error) {
        toast(showError(error));
        return;
      }

      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener');
      }
    });
  });

  // Add delivery

  $$('[data-add-deli]').forEach(button => {
    button.addEventListener('click', async () => {
      const id = button.dataset.addDeli;

      const order = orders.find(item => item.id === id);

      const { error } = await supabase
        .from('orders')
        .update({
          delivery_added: true,
          delivery_added_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) {
        toast(showError(error));
        return;
      }

      if (order?.user_id) {
        await supabase
          .from('notifications')
          .insert({
            user_id: order.user_id,
            order_id: id,
            type: 'delivery',
            title: 'Delivery Added',
            message: `Delivery has been added for Order #${String(id).slice(-8)}.`,
            voucher: {},
            is_read: false
          });
      }

      toast('Delivery added.');

      renderAdminTab();
    });
  });

  // Cancel order

  $$('[data-admin-cancel]').forEach(button => {
    button.addEventListener('click', async () => {
      const id = button.dataset.adminCancel;

      const order = orders.find(item => item.id === id);

      const reason = (
        prompt('Why are you cancelling this order? (Note for customer)') || ''
      ).trim();

      if (!reason) {
        toast('Please enter a cancel reason.');
        return;
      }

      const reasonMm = (prompt('Myanmar version of the note (optional)') || '').trim();
      button.disabled = true;
      const { error } = await supabase.rpc('admin_cancel_order', { p_id: id, p_reason: reason, p_reason_mm: reasonMm });
      if (error) { button.disabled = false; return toast(showError(error)); }
      await notify(order, 'rejected', 'Order Cancelled by Admin', `Order #${id.slice(-8)} was cancelled. Reason: ${reasonMm && reasonMm !== reason ? `${reason} / ${reasonMm}` : reason}`);
      await loadProducts();
      toast('Order cancelled.');

      renderAdminTab();
    });
  });

  // Accept / Not Accept order

  $$('[data-ord-st]').forEach(select => {
    select.addEventListener('change', async () => {
      const id = select.dataset.ordSt;
      const status = select.value;

      const order = orders.find(item => item.id === id);

      if (!order) return;

      if (status === 'Accepted') {
        select.disabled = true;
        const { error } = await supabase.rpc('admin_accept_order', { p_id: id });
        if (error) toast(showError(error));
        else {
          await notify(order, 'accepted', 'Order Accepted', `Your order #${id.slice(-8)} has been accepted.`);
          await loadProducts();
          toast('Order accepted.');
        }

      } else {
        const { error } = await supabase
          .from('orders')
          .update({
            status: 'Not Accepted',
            updated_at: new Date().toISOString()
          })
          .eq('id', id);

        if (error) {
          toast(showError(error));
          return;
        }

        toast('Marked as Not Accepted.');
      }

      await renderAdminTab();
    });
  });

  // Payment status

  $$('[data-pay-st]').forEach(select => {
    select.addEventListener('change', async () => {
      const { error } = await supabase
        .from('orders')
        .update({
          payment_status: select.value,
          updated_at: new Date().toISOString()
        })
        .eq('id', select.dataset.paySt);

      toast(
        error
          ? showError(error)
          : 'Payment updated.'
      );

      renderAdminTab();
    });
  });

  // Delete order

  $$('[data-del-ord]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!confirm('Delete order?')) return;

      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', button.dataset.delOrd);

      toast(
        error
          ? showError(error)
          : 'Deleted.'
      );

      renderAdminTab();
    });
  });
}

// =====================================================
// PRODUCT EDITOR
// =====================================================

function productEditor(product = {}) {
  const editing = !!product.id;

  const existing = (
    Array.isArray(product.images) && product.images.length
      ? product.images
      : [product.image].filter(Boolean)
  ).slice(0, 5);

  let photoCount = Math.min(
    5,
    Math.max(1, existing.length || 1)
  );

  const uploadedUrls = [...existing];

  const slotFiles = new Map();

  openPanel(`
    <div class="panel-heading">
      <span>CATALOG</span>
      <h2>${editing ? 'Edit Product' : 'Add Product'}</h2>
    </div>

    <form id="prodForm" class="checkout-form">

      <label>
        Product Name (English)
        <input
          name="name"
          required
          value="${esc(product.name || '')}"
        >
      </label>

      <label>Product Name (Myanmar)<input name="name_mm" value="${esc(product.name_mm || '')}"></label>

      <label>
        Price (MMK)
        <input
          name="price"
          type="number"
          min="0"
          required
          value="${Number(product.price) || ''}"
        >
      </label>

      <label>
        Category
        <input
          name="category"
          value="${esc(product.category || 'Mat')}"
        >
      </label>

      <label>
        How many photos to upload? (1 - 5)

        <select id="photoCountSelect">
          ${[1, 2, 3, 4, 5].map(number => `
            <option
              value="${number}"
              ${number === photoCount ? 'selected' : ''}
            >
              ${number} photo${number > 1 ? 's' : ''}
            </option>
          `).join('')}
        </select>
      </label>

      <div id="photoSlotsWrap" class="checkout-form"></div>

      <label>
        Stock
        <input
          name="stock"
          type="number"
          min="0"
          required
          value="${Number(product.stock ?? 0)}"
        >
      </label>

      <label>
        Description (English)
        <textarea name="description">${esc(product.description || '')}</textarea>
      </label>

      <label>Description (Myanmar)<textarea name="description_mm">${esc(product.description_mm || '')}</textarea></label>
      <button type="button" class="panel-secondary" id="trBtn">Translate to Myanmar</button>

      <label class="check-line">
        <input
          type="checkbox"
          name="active"
          ${product.active !== false ? 'checked' : ''}
        >
        Visible
      </label>

      <button class="panel-primary" type="submit">
        Save Product
      </button>

    </form>
  `);

  function renderSlots() {
    const wrap = $('#photoSlotsWrap');

    if (!wrap) return;

    wrap.innerHTML = Array.from(
      { length: photoCount },
      (_, index) => `
        <label>
          Upload Photo ${index + 1}
          ${uploadedUrls[index] ? '<small>(saved)</small>' : ''}

          <input
            type="file"
            class="prod-slot-file"
            data-slot="${index}"
            accept="image/*"
          >
        </label>
      `
    ).join('');

    $$('.prod-slot-file', wrap).forEach(input => {
      const index = Number(input.dataset.slot);

      if (slotFiles.has(index)) {
        const dataTransfer = new DataTransfer();

        dataTransfer.items.add(slotFiles.get(index));

        input.files = dataTransfer.files;
      }

      input.addEventListener('change', () => {
        const file = input.files?.[0];

        if (file) {
          slotFiles.set(index, file);
        } else {
          slotFiles.delete(index);
        }
      });
    });
  }

  renderSlots();

  // Fills empty Myanmar fields only; nothing is saved until the admin reviews and submits.
  $('#trBtn').addEventListener('click', async () => {
    const f = $('#prodForm').elements;
    try {
      for (const k of ['name', 'description']) {
        const text = f[k].value.trim(), out = f[`${k}_mm`];
        if (!text || out.value.trim()) continue;
        if (new TextEncoder().encode(text).length > 500) { toast(`The ${k} is too long to auto-translate.`); continue; }
        const data = await (await fetch(`https://api.mymemory.translated.net/get?langpair=en|my&q=${encodeURIComponent(text)}`)).json();
        if (Number(data.responseStatus) !== 200) throw new Error(data.responseDetails);
        if (!out.value.trim()) out.value = data.responseData.translatedText;
      }
      toast('Please review the translation before saving.');
    } catch { toast('Translation unavailable. Please type it manually.'); }
  });

  $('#photoCountSelect')?.addEventListener('change', e => {
    photoCount = Number(e.target.value) || 1;
    renderSlots();
  });

  $('#prodForm').addEventListener('submit', async e => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    const images = [];

    for (let index = 0; index < photoCount; index++) {
      const file = slotFiles.get(index);

      if (file) {
        const safeName = file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );

        const path = await uploadFile(
          'product-images',
          `${state.user.id}/p${index}_${Date.now()}_${safeName}`,
          file
        );

        images.push(
          publicUrl('product-images', path)
        );

      } else if (uploadedUrls[index]) {
        images.push(uploadedUrls[index]);
      }
    }

    const payload = {
      name: String(fd.get('name')).trim(),
      name_mm: String(fd.get('name_mm')).trim(),
      description_mm: String(fd.get('description_mm')).trim(),
      price: Number(fd.get('price')),
      category: String(fd.get('category')).trim(),
      image: images[0] || product.image || 'images/product1.jpg',
      images,
      stock: Number(fd.get('stock')),
      description: String(fd.get('description')).trim(),
      active: fd.get('active') === 'on'
    };

    const result = editing
      ? await supabase
          .from('products')
          .update(payload)
          .eq('id', product.id)
      : await supabase
          .from('products')
          .insert(payload);

    if (result.error) {
      toast(showError(result.error));
    } else {
      await loadProducts();

      toast('Saved.');

      state.adminTab = 'products';

      showAdmin();
    }
  });
}