import {
  supabase,
  $,
  icon,
  icons,
  showError,
  toast,
  state
} from './utils.js';

// ==========================================
// PSS MAT SHOP - AUTHENTICATION
// ==========================================

let authMode = 'login';
let currentUser = null;
let authInitialized = false;
let authLoading = false;

const PRODUCTION_URL =
  'https://aungmyinthuz.github.io/01_PSS_Os/';

// ==========================================
// DOM ELEMENTS
// ==========================================

const authOverlay = $('#authOverlay');
const authForm = $('#authForm');
const authEmail = $('#authEmail');
const authPassword = $('#authPassword');

const authTitle = $('#authTitle');
const authSubtitle = $('#authSubtitle');
const authMessage = $('#authMessage');

const passwordGroup = $('#passwordGroup');
const passwordToggle = $('#passwordToggle');

const loginBtn = $('#loginBtn');
const loginBtnText = $('#loginBtnText');

const googleBtn = $('#googleBtn');
const forgotPasswordBtn = $('#forgotPasswordBtn');

const authSwitchText = $('#authSwitchText');
const toggleAuthMode = $('#toggleAuthMode');

const accountBtn = $('#accountBtn');

const loginNoticeOverlay = $('#loginNoticeOverlay');
const loginNoticeClose = $('#loginNoticeClose');
const noticeLoginBtn = $('#noticeLoginBtn');

// ==========================================
// REDIRECT URL
// ==========================================

function getRedirectUrl() {
  if (location.hostname === 'aungmyinthuz.github.io') {
    return PRODUCTION_URL;
  }

  return `${location.origin}${location.pathname}`;
}

const redirectTo = getRedirectUrl();

// ==========================================
// HELPERS
// ==========================================

function showAuthMessage(message, type = 'error') {
  if (!authMessage) return;

  authMessage.textContent = message;
  authMessage.style.display = 'block';

  authMessage.classList.remove(
    'error',
    'success'
  );

  authMessage.classList.add(type);
}

function clearAuthMessage() {
  if (!authMessage) return;

  authMessage.textContent = '';
  authMessage.style.display = 'none';
}

function setLoading(loading) {
  authLoading = loading;

  if (loginBtn) {
    loginBtn.disabled = loading;
  }

  if (googleBtn) {
    googleBtn.disabled = loading;
  }

  if (loginBtnText) {
    loginBtnText.textContent = loading
      ? 'Please wait...'
      : authMode === 'login'
        ? 'Login'
        : 'Create Account';
  }
}

function getEmail() {
  return authEmail?.value.trim().toLowerCase() || '';
}

function getPassword() {
  return authPassword?.value || '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getErrorMessage(error) {
  if (!error) return 'Something went wrong. Please try again.';

  const message = error.message || '';

  if (message.includes('Invalid login credentials')) {
    return 'Email or password is incorrect.';
  }

  if (message.includes('Email not confirmed')) {
    return 'Please verify your email before logging in.';
  }

  if (message.includes('User already registered')) {
    return 'This email is already registered. Please login.';
  }

  if (message.includes('Password should be')) {
    return 'Password must contain at least 6 characters.';
  }

  if (message.includes('rate limit')) {
    return 'Too many attempts. Please try again later.';
  }

  return message || 'Authentication failed.';
}

function validateForm() {
  const email = getEmail();
  const password = getPassword();

  if (!email) {
    showAuthMessage('Please enter your email address.');
    authEmail?.focus();
    return false;
  }

  if (!isValidEmail(email)) {
    showAuthMessage('Please enter a valid email address.');
    authEmail?.focus();
    return false;
  }

  if (authMode === 'login' || authMode === 'signup') {
    if (!password) {
      showAuthMessage('Please enter your password.');
      authPassword?.focus();
      return false;
    }

    if (password.length < 6) {
      showAuthMessage(
        'Password must contain at least 6 characters.'
      );
      authPassword?.focus();
      return false;
    }
  }

  return true;
}

// ==========================================
// AUTH MODAL
// ==========================================

export function openAuthModal(mode = 'login') {
  setAuthMode(mode);

  if (authOverlay) {
    authOverlay.classList.add('active');
    authOverlay.style.display = 'flex';
  }

  clearAuthMessage();

  setTimeout(() => {
    authEmail?.focus();
  }, 100);
}

export function closeAuthModal() {
  if (authOverlay) {
    authOverlay.classList.remove('active');
    authOverlay.style.display = 'none';
  }

  clearAuthMessage();

  if (authForm) {
    authForm.reset();
  }
}

export function setAuthMode(mode = 'login') {
  authMode = mode === 'signup' ? 'signup' : 'login';

  clearAuthMessage();

  const isLogin = authMode === 'login';

  if (authTitle) {
    authTitle.textContent = isLogin
      ? 'Welcome Back'
      : 'Create Account';
  }

  if (authSubtitle) {
    authSubtitle.textContent = isLogin
      ? 'Login to continue shopping'
      : 'Create your account to get started';
  }

  if (loginBtnText) {
    loginBtnText.textContent = isLogin
      ? 'Login'
      : 'Create Account';
  }

  if (passwordGroup) {
    passwordGroup.style.display = 'block';
  }

  if (forgotPasswordBtn) {
    forgotPasswordBtn.style.display = isLogin
      ? ''
      : 'none';
  }

  if (authSwitchText) {
    authSwitchText.textContent = isLogin
      ? "Don't have an account?"
      : 'Already have an account?';
  }

  if (toggleAuthMode) {
    toggleAuthMode.textContent = isLogin
      ? 'Create Account'
      : 'Login';
  }
}

// ==========================================
// LOGIN
// ==========================================

async function loginWithEmail() {
  if (authLoading || !validateForm()) return;

  const email = getEmail();
  const password = getPassword();

  setLoading(true);
  clearAuthMessage();

  try {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    currentUser = data.user;

    toast?.('Login successful');

    closeAuthModal();

  } catch (error) {
    showAuthMessage(getErrorMessage(error));
  } finally {
    setLoading(false);
  }
}

// ==========================================
// SIGN UP
// ==========================================

async function signupWithEmail() {
  if (authLoading || !validateForm()) return;

  const email = getEmail();
  const password = getPassword();

  setLoading(true);
  clearAuthMessage();

  try {
    const { data, error } =
      await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectTo
        }
      });

    if (error) throw error;

    if (data.session) {
      currentUser = data.user;

      toast?.('Account created successfully');

      closeAuthModal();
    } else {
      showAuthMessage(
        'Account created. Please check your email and verify your account.',
        'success'
      );
    }

  } catch (error) {
    showAuthMessage(getErrorMessage(error));
  } finally {
    setLoading(false);
  }
}

// ==========================================
// GOOGLE LOGIN
// ==========================================

async function loginWithGoogle() {
  if (authLoading) return;

  setLoading(true);
  clearAuthMessage();

  try {
    const { error } =
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo
        }
      });

    if (error) throw error;

  } catch (error) {
    showAuthMessage(getErrorMessage(error));
    setLoading(false);
  }
}

// ==========================================
// FORGOT PASSWORD
// ==========================================

async function resetPassword() {
  const email = getEmail();

  if (!email) {
    showAuthMessage(
      'Please enter your email address first.'
    );
    authEmail?.focus();
    return;
  }

  if (!isValidEmail(email)) {
    showAuthMessage('Please enter a valid email address.');
    return;
  }

  setLoading(true);
  clearAuthMessage();

  try {
    const { error } =
      await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo
        }
      );

    if (error) throw error;

    showAuthMessage(
      'Password reset link has been sent to your email.',
      'success'
    );

  } catch (error) {
    showAuthMessage(getErrorMessage(error));
  } finally {
    setLoading(false);
  }
}

// ==========================================
// LOGOUT
// ==========================================

export async function logout() {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    currentUser = null;

    toast?.('Logged out successfully');

  } catch (error) {
    toast?.(getErrorMessage(error));
  }
}

// ==========================================
// LOGIN NOTICE
// ==========================================

export function openLoginNotice() {
  if (loginNoticeOverlay) {
    loginNoticeOverlay.classList.add('active');
    loginNoticeOverlay.style.display = 'flex';
  }
}

export function closeLoginNotice() {
  if (loginNoticeOverlay) {
    loginNoticeOverlay.classList.remove('active');
    loginNoticeOverlay.style.display = 'none';
  }
}

// ==========================================
// REQUIRE LOGIN
// ==========================================

export function requireUser() {
  if (currentUser || state?.user) {
    return true;
  }

  openLoginNotice();
  return false;
}

// ==========================================
// AUTH STATE
// ==========================================

function updateAuthState(user) {
  currentUser = user || null;

  if (state) {
    state.user = currentUser;
  }

  if (accountBtn) {
    if (currentUser) {
      accountBtn.title = currentUser.email || 'My Account';
      accountBtn.setAttribute('aria-label', 'My Account');
    } else {
      accountBtn.title = 'Login';
      accountBtn.setAttribute('aria-label', 'Login');
    }
  }

  document.dispatchEvent(
    new CustomEvent('authStateChanged', {
      detail: {
        user: currentUser,
        isLoggedIn: !!currentUser
      }
    })
  );
}

// ==========================================
// PASSWORD VISIBILITY
// ==========================================

function togglePasswordVisibility() {
  if (!authPassword) return;

  const isPassword =
    authPassword.type === 'password';

  authPassword.type = isPassword
    ? 'text'
    : 'password';

  if (passwordToggle) {
    passwordToggle.setAttribute(
      'aria-label',
      isPassword ? 'Hide password' : 'Show password'
    );
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function bindEvents() {
  // Email login / signup
  authForm?.addEventListener('submit', event => {
    event.preventDefault();

    if (authMode === 'signup') {
      signupWithEmail();
    } else {
      loginWithEmail();
    }
  });

  // Switch login/signup
  toggleAuthMode?.addEventListener('click', event => {
    event.preventDefault();

    setAuthMode(
      authMode === 'login' ? 'signup' : 'login'
    );
  });

  // Google login
  googleBtn?.addEventListener('click', event => {
    event.preventDefault();
    loginWithGoogle();
  });

  // Forgot password
  forgotPasswordBtn?.addEventListener('click', event => {
    event.preventDefault();
    resetPassword();
  });

  // Show / hide password
  passwordToggle?.addEventListener('click', event => {
    event.preventDefault();
    togglePasswordVisibility();
  });

  // Account button
  accountBtn?.addEventListener('click', event => {
    event.preventDefault();

    if (currentUser) {
      document.dispatchEvent(
        new CustomEvent('openAccount')
      );
    } else {
      openAuthModal('login');
    }
  });

  // Login notice
  loginNoticeClose?.addEventListener(
    'click',
    closeLoginNotice
  );

  noticeLoginBtn?.addEventListener('click', () => {
    closeLoginNotice();
    openAuthModal('login');
  });

  // Close modal by clicking outside
  authOverlay?.addEventListener('click', event => {
    if (event.target === authOverlay) {
      closeAuthModal();
    }
  });

  loginNoticeOverlay?.addEventListener(
    'click',
    event => {
      if (event.target === loginNoticeOverlay) {
        closeLoginNotice();
      }
    }
  );

  // Escape key
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeAuthModal();
      closeLoginNotice();
    }
  });
}

// ==========================================
// INITIALIZE AUTH
// ==========================================

export async function initAuth() {
  if (authInitialized) return;

  authInitialized = true;

  bindEvents();

  try {
    const {
      data: { session },
      error
    } = await supabase.auth.getSession();

    if (error) throw error;

    updateAuthState(session?.user || null);

  } catch (error) {
    console.error('Auth initialization error:', error);
  }

  supabase.auth.onAuthStateChange(
    (_event, session) => {
      updateAuthState(session?.user || null);
    }
  );
}

// ==========================================
// EXPORTS
// ==========================================

export {
  loginWithEmail,
  signupWithEmail,
  loginWithGoogle,
  resetPassword
};