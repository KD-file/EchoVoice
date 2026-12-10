/* EchoVoice — Sign up page. */
import { binders, inputCls, navigateTo, pages, renderInterfaceWithExternalGuide, renderLogo, saveStore, shell, showToast, state } from '../core.js';

function renderSignupScreen() {
  const inner = `
    <form id="signup-form" class="max-w-md mx-auto space-y-4 py-2">
      <div><label for="signup-email" class="block text-sm font-bold text-slate-800 mb-1.5">Email</label><input id="signup-email" type="email" placeholder="parent@example.com" class="${inputCls}" /></div>
      <div><label for="signup-username" class="block text-sm font-bold text-slate-800 mb-1.5">Username</label><input id="signup-username" type="text" placeholder="Choose a friendly username" class="${inputCls}" /></div>
      <div><label for="signup-password" class="block text-sm font-bold text-slate-800 mb-1.5">Password</label><input id="signup-password" type="password" placeholder="Create a password" class="${inputCls}" /></div>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="button" data-action="go-login" class="btn-tactile py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Cancel</button>
        <button type="submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile">Sign up</button>
      </div>
    </form>`;
  return shell('signup-heading', 'border-sky-100', `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="signup-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">Sign Up</h1></div>`,
    renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-sky-200' }));
}

pages['signup'] = renderSignupScreen;

export function bindSignupScreen() {
  const signupForm = document.getElementById('signup-form');
  if (signupForm) signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = document.getElementById('signup-username').value.trim(); if (n) state.profile.name = n;
    saveStore(); showToast(`Account created! Welcome to Echovoice, ${state.profile.name}!`); navigateTo('home');
  });
}
binders['signup'] = bindSignupScreen;
