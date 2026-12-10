/* EchoVoice — Login page. */
import { binders, escapeHtml, inputCls, navigateTo, pages, renderInterfaceWithExternalGuide, renderLogo, saveStore, shell, showToast, state } from '../core.js';

function renderLoginScreen() {
  const inner = `
    <form id="login-form" class="max-w-md mx-auto space-y-4 py-2">
      <div><label for="login-username" class="block text-sm font-bold text-slate-800 mb-1.5">Username</label>
        <input id="login-username" type="text" value="${escapeHtml(state.profile.name)}" placeholder="Enter username" class="${inputCls}" /></div>
      <div><label for="login-password" class="block text-sm font-bold text-slate-800 mb-1.5">Password</label>
        <input id="login-password" type="password" value="••••••••" placeholder="Enter password" class="${inputCls}" /></div>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Log in</button>
        <button type="button" data-action="go-signup" class="btn-tactile py-3.5 px-4 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-base border-2 border-amber-300">Sign up</button>
      </div>
    </form>`;
  return shell('login-heading', 'border-indigo-100', `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="login-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">LOGIN</h1></div>`,
    renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-indigo-200' }));
}

pages['login'] = renderLoginScreen;

export function bindLoginScreen() {
  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = document.getElementById('login-username').value.trim(); if (n) state.profile.name = n;
    saveStore(); showToast(`Welcome back, ${state.profile.name}!`); navigateTo('home');
  });
}
binders['login'] = bindLoginScreen;
