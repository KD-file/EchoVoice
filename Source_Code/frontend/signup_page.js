/* EchoVoice — Sign up page. */
import { binders, inputCls, navigateTo, pages, renderInterfaceWithExternalGuide, renderLogo, shell, showToast, signupAccount } from './core.js';

function renderSignupScreen() {
  const inner = `
    <form id="signup-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div id="signup-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div><label for="signup-email" class="block text-sm font-bold text-slate-800 mb-1.5">Email</label>
        <input id="signup-email" type="email" autocomplete="email" placeholder="parent@example.com" class="${inputCls}" /></div>
      <div><label for="signup-username" class="block text-sm font-bold text-slate-800 mb-1.5">Username</label>
        <input id="signup-username" type="text" autocomplete="username" placeholder="Choose a friendly username" class="${inputCls}" /></div>
      <div><label for="signup-password" class="block text-sm font-bold text-slate-800 mb-1.5">Password</label>
        <input id="signup-password" type="password" autocomplete="new-password" placeholder="At least 6 characters" class="${inputCls}" /></div>
      <div><label for="signup-confirm" class="block text-sm font-bold text-slate-800 mb-1.5">Confirm password</label>
        <input id="signup-confirm" type="password" autocomplete="new-password" placeholder="Type it again" class="${inputCls}" /></div>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="button" data-action="go-login" class="btn-tactile py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Cancel</button>
        <button type="submit" id="signup-submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Sign up</button>
      </div>
    </form>`;
  return shell('signup-heading', 'border-sky-100', `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="signup-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">Sign Up</h1></div>`,
    renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-sky-200' }));
}

pages['signup'] = renderSignupScreen;

export function bindSignupScreen() {
  const signupForm = document.getElementById('signup-form');
  if (!signupForm) return;
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('signup-error');
    const submit = document.getElementById('signup-submit');
    const email = document.getElementById('signup-email').value.trim();
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    const fail = (message) => {
      if (errorBox) { errorBox.textContent = message; errorBox.classList.remove('hidden'); }
    };
    if (errorBox) errorBox.classList.add('hidden');
    if (!email || !username || !password) { fail('Fill in your email, username and password.'); return; }
    if (password.length < 6) { fail('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { fail('The two passwords do not match.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Creating...'; }
    try {
      await signupAccount({ email, username, password });
      showToast(`Account created! Welcome to Echovoice, ${username}!`);
      navigateTo('home');
    } catch (err) {
      fail(err.message || 'Could not create the account. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Sign up'; }
    }
  });
}
binders['signup'] = bindSignupScreen;
