import { supabase, $, icons, closePanel, openPanel, state } from './utils.js';
import { initAuth, closeAuthModal, closeLoginNotice } from './auth.js';
import { initMenu, closeSideMenu, loadNotifications, subscribeToNotifications, showNotifications } from './menu.js';
import { initShopEvents, loadProducts, loadHeroAds, loadLocalUserData, closeDetailModal, showCart, showWishlist, showOrders, showCategories, showAccount, updateCartCount } from './shop.js';
import { showAdmin } from './admin.js';
import { initI18n, t } from './i18n.js';
import { renderProducts } from './shop.js';

initI18n(() => { renderProducts(); closePanel(); closeDetailModal(); });

function syncNavbarOffset() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  const offset = Math.ceil(nav.getBoundingClientRect().height + 28);
  document.documentElement.style.setProperty('--nav-offset', `${offset}px`);
}
window.addEventListener('resize', syncNavbarOffset);
syncNavbarOffset();

$('#shopClose')?.addEventListener('click', closePanel);
$('#shopOverlay')?.addEventListener('click', e => { if (e.target.id === 'shopOverlay') closePanel(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePanel(); closeSideMenu(); closeAuthModal(); closeLoginNotice(); closeDetailModal(); } });

initAuth(() => showAccount(showAdmin));
initMenu({
  '#cart': showCart,
  '#wishlist': showWishlist,
  '#orders': showOrders,
  '#notifications': showNotifications,
  '#categories': showCategories,
  '#account': () => showAccount(showAdmin),
  '#contact': () => openPanel(`<div class="panel-heading"><span>SUPPORT</span><h2>Contact Us</h2></div><div class="account-card"><h3>PSS Mat Shop</h3><p>Contact us for custom orders and delivery.</p></div>`),
  '#about': () => openPanel(`<div class="panel-heading"><span>STORE</span><h2>About Us</h2></div><div class="account-card"><h3>PSS Mat Shop</h3><p>Quality mats with COD & Mobile Banking.</p></div>`)
});
initShopEvents();

async function handleAuth(next) {
  state.user = next || null;
  state.isAdmin = false;
  state.isOwner = false;
  if (state.user) {
    const { data } = await supabase.from('admin_users').select('user_id,role').eq('user_id', state.user.id).maybeSingle();
    state.isAdmin = !!data;
    state.isOwner = data?.role === 'owner';
  }
  loadLocalUserData();
  await loadNotifications();
  await subscribeToNotifications();
  syncNavbarOffset();
  const btn = $('#accountBtn');
  if (btn) { btn.innerHTML = `<i data-lucide="${state.user ? 'user-check' : 'user'}"></i>`; icons(); }
  if (!state.user) { state.cart = []; state.wishlist.clear(); updateCartCount(); }
}

supabase.auth.onAuthStateChange(async (ev, session) => {
  if (ev === 'PASSWORD_RECOVERY' && session?.user) {
    const newPassword = prompt(t('Enter your new password (min 6 characters):'));
    if (newPassword && newPassword.length >= 6) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      alert(error ? error.message : t('Password updated successfully.'));
    }
  }
  setTimeout(() => handleAuth(session?.user || null), 0);
});

(async () => {
  await Promise.all([loadProducts(), loadHeroAds()]);
  const { data: { session } } = await supabase.auth.getSession();
  await handleAuth(session?.user || null);
})();
icons();