/* EchoVoice — Login page. */
import {
  binders, escapeHtml, inputCls, lastUsername, loginAccount, navigateTo, pages,
  renderInterfaceWithExternalGuide, renderLogo, setVerificationTarget, shell,
  showToast, state,
} from './core.js';

function renderLoginScreen() {
  const prefill = lastUsername() || state.profile.name || '';
  const inner = `
    <form id="login-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div id="login-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div id="login-verify-hint" class="hidden rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-semibold text-amber-950">
        This account still needs its email confirmed.
        <button type="button" id="login-verify-link" class="font-bold text-indigo-700 underline ml-1">Enter the code</button>
      </div>
      <div><label for="login-username" class="block text-sm font-bold text-slate-800 mb-1.5">Username</label>
        <input id="login-username" type="text" value="${escapeHtml(prefill)}" autocomplete="username" placeholder="Enter username" class="${inputCls}" /></div>
      <div><label for="login-password" class="block text-sm font-bold text-slate-800 mb-1.5">Password</label>
        <input id="login-password" type="password" autocomplete="current-password" placeholder="Enter password" class="${inputCls}" /></div>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="submit" id="login-submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Log in</button>
        <button type="button" data-action="go-signup" class="btn-tactile py-3.5 px-4 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-base border-2 border-amber-300">Sign up</button>
      </div>
      <p class="text-xs sm:text-sm text-slate-600 text-center pt-1">Forgot your password?
        <button type="button" data-action="go-forgot" class="font-bold text-indigo-700 underline">Reset it with a code</button>
      </p>
      <p class="text-xs sm:text-sm text-slate-600 text-center">New to Echovoice? Tap <strong>Sign up</strong> to create your account.</p>
    </form>`;
  return shell('login-heading', 'border-indigo-100', `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="login-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">LOGIN</h1></div>`,
    renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-indigo-200' }));
}

pages['login'] = renderLoginScreen;

export function bindLoginScreen() {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;
  let unverifiedTarget = null;

  const verifyLink = document.getElementById('login-verify-link');
  if (verifyLink) {
    verifyLink.addEventListener('click', () => {
      if (unverifiedTarget) setVerificationTarget(unverifiedTarget);
      navigateTo('signup');
    });
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('login-error');
    const verifyHint = document.getElementById('login-verify-hint');
    const submit = document.getElementById('login-submit');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const fail = (message) => {
      if (errorBox) { errorBox.textContent = message; errorBox.classList.remove('hidden'); }
    };
    if (errorBox) errorBox.classList.add('hidden');
    if (verifyHint) verifyHint.classList.add('hidden');
    if (!username || !password) { fail('Enter your username and password.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Logging in...'; }
    try {
      await loginAccount({ username, password });
      setVerificationTarget(null);
      showToast(`Welcome back, ${state.profile.name}!`);
      navigateTo('home');
    } catch (err) {
      if (err.code === 'email_unverified') {
        const email = (err.data && err.data.detail && err.data.detail.email) || '';
        unverifiedTarget = email ? { email, username } : null;
        fail(err.message || 'Please verify your email before logging in.');
        if (verifyHint && unverifiedTarget) verifyHint.classList.remove('hidden');
        return;
      }
      fail(err.message || 'Could not log in. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Log in'; }
    }
  });
}
binders['login'] = bindLoginScreen;
