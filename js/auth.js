import { supabase, $, icon, icons, showError, toast, state } from './utils.js';

let authMode = 'login';
const authOverlay = $('#authOverlay');
// GitHub Pages project URL must include the exact repository path.
// Supabase will return OAuth users to this page after authentication.
const redirectTo = location.hostname === 'aungmyinthuz.github.io'
  ? 'https://aungmyinthuz.github.io/01_PSS_Os/'
  : `${location.origin}${location.pathname}`;

function setAuthMsg(text = '', type = '') {
  const el = $('#authMessage');
  if (!el) return;
  el.textContent = text;
  el.className = type ? `auth-message ${type}` : 'auth-message';
}

export function openAuthModal() {
  authOverlay?.classList.add('active');
  authOverlay?.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

export function closeAuthModal() {
  authOverlay?.classList.remove('active');
  authOverlay?.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  setAuthMsg('');
}

export function openLoginNotice() { $('#loginNoticeOverlay')?.classList.add('active'); }
export function closeLoginNotice() { $('#loginNoticeOverlay')?.classList.remove('active'); }
export const requireUser = async () => state.user ? true : (openLoginNotice(), false);

export function setAuthMode(m) {
  authMode = m;
  const pwGroup = $('#passwordGroup');
  const forgotBtn = $('#forgotPasswordBtn');
  const pwInput = $('#authPassword');

  if (m === 'reset') {
    $('#authTitle').textContent = 'Reset Password';
    $('#authSubtitle').textContent = 'Enter your email to receive a reset link';
    $('#loginBtnText').textContent = 'Send Reset Link';
    $('#authSwitchText').textContent = 'Remembered your password?';
    $('#toggleAuthMode').textContent = 'Back to Login';
    if (pwGroup) pwGroup.style.display = 'none';
    if (forgotBtn) forgotBtn.style.display = 'none';
    if (pwInput) { pwInput.required = false; pwInput.value = ''; }
  } else {
    if (pwGroup) pwGroup.style.display = '';
    if (forgotBtn) forgotBtn.style.display = '';
    if (pwInput) pwInput.required = true;
    $('#authTitle').textContent = m === 'login' ? 'Welcome Back' : 'Create Account';
    $('#authSubtitle').textContent = m === 'login' ? 'Login to continue shopping' : 'Create your account with email & password';
    $('#loginBtnText').textContent = m === 'login' ? 'Login' : 'Create Account';
    $('#authSwitchText').textContent = m === 'login' ? "Don't have an account?" : 'Already have an account?';
    $('#toggleAuthMode').textContent = m === 'login' ? 'Create Account' : 'Login';
  }
  setAuthMsg('');
}

export function initAuth(onAccountClick) {
  setAuthMode('login');
  $('#authClose')?.addEventListener('click', closeAuthModal);
  authOverlay?.addEventListener('click', e => { if (e.target === authOverlay) closeAuthModal(); });
  $('#toggleAuthMode')?.addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));
  $('#forgotPasswordBtn')?.addEventListener('click', () => setAuthMode('reset'));

  $('#passwordToggle')?.addEventListener('click', () => {
    const i = $('#authPassword');
    i.type = i.type === 'password' ? 'text' : 'password';
    $('#passwordToggle').innerHTML = icon(i.type === 'password' ? 'eye' : 'eye-off');
    icons();
  });

  $('#authForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#authEmail').value.trim();
    const password = $('#authPassword').value;
    const btn = $('#loginBtn');
    btn.disabled = true;
    setAuthMsg('');

    try {
      if (authMode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        setAuthMsg('Password reset link sent. Check your email (and Spam folder).');
        toast('Reset email sent.');
        return;
      }

      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        closeAuthModal();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: email.split('@')[0] }
          }
        });
        if (error) throw error;
        if (!data.session) {
          setAuthMsg('Account created. Check your email to confirm before logging in.');
          toast('Confirm email to finish signup.');
        } else {
          closeAuthModal();
        }
      }
    } catch (err) {
      setAuthMsg(showError(err), 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('#googleBtn')?.addEventListener('click', async () => {
    setAuthMsg('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } }
    });
    if (error) setAuthMsg(showError(error), 'error');
  });

  $('#accountBtn')?.addEventListener('click', () => state.user ? onAccountClick() : (setAuthMode('login'), openAuthModal()));
  $('#loginNoticeClose')?.addEventListener('click', closeLoginNotice);
  $('#noticeLoginBtn')?.addEventListener('click', () => { closeLoginNotice(); setAuthMode('login'); openAuthModal(); });
}