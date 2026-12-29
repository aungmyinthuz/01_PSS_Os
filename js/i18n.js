export const lang = () => localStorage.getItem('pssm_lang') === 'mm' ? 'mm' : 'en';
export const pick = (o, k) => (lang() === 'mm' && o?.[`${k}_mm`]) || o?.[k] || '';
const D = Object.fromEntries(`Home=ပင်မ|Shop=ဈေးဆိုင်|Shop Menu=ဆိုင်မီနူး|Categories=အမျိုးအစားများ|Cart=ခြင်းတောင်း|Wishlist=နှစ်သက်စာရင်း|My Orders=ကျွန်ုပ်၏ အော်ဒါများ|Notifications=အသိပေးချက်များ|My Account=ကျွန်ုပ်၏ အကောင့်|Contact=ဆက်သွယ်ရန်|About Us=ကျွန်ုပ်တို့အကြောင်း|Search products...=ပစ္စည်းရှာရန်...|Our Collection=ကျွန်ုပ်တို့၏ ပစ္စည်းများ|Featured Products=အထူးပစ္စည်းများ|View All=အားလုံးကြည့်ရန်|No products found=ပစ္စည်းမတွေ့ပါ|Try another keyword.=အခြားစကားလုံးဖြင့် ရှာပါ။|Detail=အသေးစိတ်|Add=ထည့်ရန်|Add to Cart=ခြင်းတောင်းထဲထည့်ရန်|Out of stock=ပစ္စည်းကုန်နေသည်|Out of stock.=ပစ္စည်းကုန်နေသည်။|Added to cart.=ခြင်းတောင်းထဲ ထည့်ပြီးပါပြီ။|YOUR BAG=သင့်ခြင်းတောင်း|Shopping Cart=ဈေးခြင်းတောင်း|Subtotal=ကျသင့်ငွေ|Proceed to Checkout=ငွေရှင်းရန်|Your cart is empty=ခြင်းတောင်း ဗလာဖြစ်နေသည်|SAVED=သိမ်းထားသည်|My Wishlist=ကျွန်ုပ်၏ နှစ်သက်စာရင်း|No saved products=သိမ်းထားသော ပစ္စည်းမရှိပါ|BROWSE=ကြည့်ရှုရန်|All=အားလုံး|FINAL STEP=နောက်ဆုံးအဆင့်|Checkout=ငွေရှင်းရန်|Full name=အမည်အပြည့်အစုံ|Phone=ဖုန်း|Address=လိပ်စာ|Notes=မှတ်ချက်|Payment=ငွေပေးချေမှု|Cash on Delivery=ပစ္စည်းရောက်ငွေချေ|Mobile Banking=မိုဘိုင်းဘဏ်|Receipt=ငွေလွှဲပြေစာ|Preview Invoice=ပြေစာကြိုကြည့်ရန်|Invoice Preview=ပြေစာအကြို|Invoice=ပြေစာ|Product=ပစ္စည်း|Qty=အရေအတွက်|Unit Price=တစ်ခုဈေး|Amount=ငွေပမာဏ|Tax=အခွန်|Discount=လျှော့ဈေး|Delivery Fee=ပို့ခ|Gate Fee=ဂိတ်ခ|Grand Total=စုစုပေါင်း|Confirm Order=အော်ဒါအတည်ပြုရန်|Back=နောက်သို့|Payment is currently closed=ငွေပေးချေမှု ယာယီပိတ်ထားသည်|Please try again later.=နောက်မှ ထပ်ကြိုးစားပါ။|Please upload payment receipt.=ငွေလွှဲပြေစာ တင်ပါ။|Order placed!=အော်ဒါတင်ပြီးပါပြီ!|HISTORY=မှတ်တမ်း|No orders yet.=အော်ဒါ မရှိသေးပါ။|Pending=စောင့်ဆိုင်းဆဲ|Accepted=လက်ခံပြီး|Not Accepted=လက်မခံသေး|Cancelled=ပယ်ဖျက်ပြီး|Cancel Order=အော်ဒါဖျက်ရန်|Cancel this order?=ဤအော်ဒါကို ဖျက်မလား?|Order cancelled.=အော်ဒါ ဖျက်ပြီးပါပြီ။|Accepted (Cannot cancel)=လက်ခံပြီး (ဖျက်၍မရ)|ACCOUNT=အကောင့်|Customer=ဝယ်ယူသူ|Admin Dashboard=Admin Dashboard|Sign Out=ထွက်ရန်|SUPPORT=အကူအညီ|Contact Us=ဆက်သွယ်ရန်|Contact us for custom orders and delivery.=အထူးအော်ဒါနှင့် ပို့ဆောင်မှုအတွက် ဆက်သွယ်ပါ။|STORE=ဆိုင်|Quality mats with COD & Mobile Banking.=အရည်အသွေးကောင်း ဖျာများ၊ ပစ္စည်းရောက်ငွေချေနှင့် မိုဘိုင်းဘဏ်ဖြင့် ရနိုင်ပါသည်။|Welcome Back=ပြန်လည်ကြိုဆိုပါသည်|Login to continue shopping=ဈေးဝယ်ရန် ဝင်ပါ|Create Account=အကောင့်အသစ်ဖွင့်ရန်|Create your account with email & password=အီးမေးလ်နှင့် စကားဝှက်ဖြင့် အကောင့်ဖွင့်ပါ|Login=ဝင်ရန်|Email=အီးမေးလ်|Password=စကားဝှက်|Forgot password?=စကားဝှက်မေ့နေပါသလား?|Reset Password=စကားဝှက်ပြန်သတ်မှတ်ရန်|Enter your email to receive a reset link=လင့်ခ်ရယူရန် အီးမေးလ်ထည့်ပါ|Send Reset Link=လင့်ခ်ပို့ရန်|Remembered your password?=စကားဝှက် မှတ်မိပြီလား?|Back to Login=ဝင်ရန်သို့ ပြန်ရန်|Don't have an account?=အကောင့် မရှိသေးဘူးလား?|Already have an account?=အကောင့် ရှိပြီးသားလား?|OR=သို့မဟုတ်|Continue with Google=Google ဖြင့် ဆက်ရန်|Login Required=ဝင်ရန် လိုအပ်သည်|Please login to your account before selecting a product.=ပစ္စည်းမရွေးမီ အကောင့်ဝင်ပါ။|Email or password is incorrect.=အီးမေးလ် သို့မဟုတ် စကားဝှက် မှားနေသည်။|This email is already registered.=ဤအီးမေးလ်ဖြင့် အကောင့်ရှိပြီးသားပါ။|Account created. Check your email to confirm before logging in.=အကောင့်ဖွင့်ပြီးပါပြီ။ မဝင်မီ အီးမေးလ်တွင် အတည်ပြုပါ။|Confirm email to finish signup.=အီးမေးလ် အတည်ပြုပါ။|Password reset link sent. Check your email (and Spam folder).=လင့်ခ်ပို့ပြီးပါပြီ။ အီးမေးလ် (Spam) ကို စစ်ပါ။|Reset email sent.=အီးမေးလ် ပို့ပြီးပါပြီ။|Enter your new password (min 6 characters):=စကားဝှက်အသစ် ထည့်ပါ (အနည်းဆုံး ၆ လုံး)|Password updated successfully.=စကားဝှက် ပြောင်းပြီးပါပြီ။|ALERTS & VOUCHERS=အသိပေးချက်များ|Mark all read=အားလုံးဖတ်ပြီး|Clear all=အားလုံးရှင်းရန်|Mark read=ဖတ်ပြီး|Delete all notifications?=အသိပေးချက်အားလုံး ဖျက်မလား?|No notifications yet=အသိပေးချက် မရှိသေးပါ|Print Voucher=ပြေစာထုတ်ရန်|Order Accepted=အော်ဒါ လက်ခံပြီး|Order Cancelled by Admin=Admin မှ အော်ဒါဖျက်လိုက်သည်|Delivery Added=ပို့ဆောင်မှု ထည့်ပြီး|Fees Updated=ပို့ခ ပြင်ဆင်ပြီး|Not enough stock for this item.=ပစ္စည်း မလုံလောက်ပါ။|Prices or fees changed. Please review the invoice again.=ဈေးနှုန်း ပြောင်းသွားပါသည်။ ပြေစာကို ပြန်စစ်ပါ။`.split('|').map(s => s.split('=')));
const R = [
  [/^In stock: (\d+)$/, 'လက်ကျန်: $1'], [/^Cancel reason: ([\s\S]*)$/, 'ဖျက်ရသည့်အကြောင်း: $1'],
  [/^(.*) · Delivery: Added$/, '$1 · ပို့ဆောင်မှု: ထည့်ပြီး'], [/^(.*) · Delivery: Pending$/, '$1 · ပို့ဆောင်မှု: စောင့်ဆိုင်းဆဲ'],
  [/^Your order #(\w+) has been accepted\.$/, 'သင့်အော်ဒါ #$1 ကို လက်ခံပြီးပါပြီ။'],
  [/^Order #(\w+) was cancelled\. Reason: ([\s\S]*)$/, 'အော်ဒါ #$1 ကို ဖျက်လိုက်ပါသည်။ အကြောင်းရင်း: $2'],
  [/^Delivery has been added for Order #(\w+)\.$/, 'အော်ဒါ #$1 အတွက် ပို့ဆောင်မှု ထည့်ပြီးပါပြီ။'],
  [/^Fees for order #(\w+) changed\. New total: (.*)$/, 'အော်ဒါ #$1 ၏ ပို့ခ ပြောင်းထားပါသည်။ စုစုပေါင်း: $2']
];
export function t(s) {
  if (lang() !== 'mm') return s;
  const k = String(s).replace(/\s+/g, ' ').trim();
  if (D[k]) return String(s).replace(/\S[\s\S]*\S|\S/, () => D[k]);
  const r = R.find(([re]) => re.test(k));
  return r ? k.replace(r[0], r[1]) : s;
}
const ATTR = ['placeholder', 'aria-label'];
function apply(n) {
  if (n.nodeType === 3) {
    if (n.parentElement?.closest('script,style,textarea,[translate="no"]')) return;
    if (n.nodeValue !== n._out) n._en = n.nodeValue;
    n._out = t(n._en);
    if (n.nodeValue !== n._out) n.nodeValue = n._out;
  } else if (n.nodeType === 1 && !n.closest('[translate="no"]')) {
    ATTR.forEach(a => { if (n.hasAttribute(a)) { n._a ??= {}; n._a[a] ??= n.getAttribute(a); n.setAttribute(a, t(n._a[a])); } });
    n.childNodes.forEach(apply);
  }
}
export function initI18n(onChange) {
  const set = l => {
    localStorage.setItem('pssm_lang', l); document.documentElement.lang = l === 'mm' ? 'my' : 'en'; apply(document.body);
    document.querySelectorAll('[data-lang]').forEach(b => b.className = b.dataset.lang === l ? 'panel-small active' : 'panel-small');
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) { set(b.dataset.lang); onChange(); } });
  new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? apply(m.target) : m.addedNodes.forEach(apply)))
    .observe(document.body, { childList: true, characterData: true, subtree: true });
  set(lang());
}
