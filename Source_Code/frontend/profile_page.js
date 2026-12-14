/* EchoVoice — Profile page. */
import { binders, escapeHtml, pages, render, renderInterfaceWithExternalGuide, renderTopNav, saveProfileToServer, saveStore, shell, state } from './core.js';

function renderProfileScreen() {
  const { name, age, gender, birthdate, editing, savedMessage } = state.profile;
  const dis = editing ? '' : 'disabled';
  const fs = editing ? 'bg-white border-indigo-400 text-slate-900' : 'bg-white/90 border-slate-200 text-slate-800';
  const inner = `
    <div class="max-w-lg mx-auto">
      <h1 id="profile-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-5">PROFILE</h1>
      ${savedMessage ? `<div role="status" class="mb-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900 text-center">✅ ${escapeHtml(savedMessage)}</div>` : ''}
      <form id="profile-form" class="space-y-4">
        <div><label for="profile-name" class="block text-sm font-bold text-slate-800 mb-1.5">Name</label><input id="profile-name" type="text" value="${escapeHtml(name)}" ${dis} class="w-full px-4 py-3.5 rounded-2xl border-2 text-base font-semibold transition ${fs}" /></div>
        <div><label for="profile-age" class="block text-sm font-bold text-slate-800 mb-1.5">Age</label><input id="profile-age" type="number" min="2" max="99" value="${escapeHtml(age)}" ${dis} class="w-full px-4 py-3.5 rounded-2xl border-2 text-base font-semibold transition ${fs}" /></div>
        <div><label for="profile-birthdate" class="block text-sm font-bold text-slate-800 mb-1.5">Birthdate</label><input id="profile-birthdate" type="date" value="${escapeHtml(birthdate)}" ${dis} class="w-full px-4 py-3.5 rounded-2xl border-2 text-base font-semibold transition ${fs}" /></div>
        <div><label for="profile-gender" class="block text-sm font-bold text-slate-800 mb-1.5">Gender</label>
          <select id="profile-gender" ${dis} class="w-full px-4 py-3.5 rounded-2xl border-2 text-base font-semibold transition ${fs}">
            ${['Boy', 'Girl', 'Prefer not to say'].map((g) => `<option value="${g}" ${gender === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select></div>
        <div class="pt-4 grid grid-cols-2 gap-4">
          <button type="button" id="btn-edit-profile" class="btn-tactile py-3.5 px-5 rounded-2xl font-bold text-base border-2 transition ${editing ? 'bg-amber-100 border-amber-300 text-amber-950' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900'}">${editing ? 'Editing...' : 'EDIT'}</button>
          <button type="submit" class="btn-tactile py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">SAVE</button>
        </div>
      </form>
    </div>`;
  return shell('profile-heading', 'border-indigo-100/80', renderTopNav('profile'), renderInterfaceWithExternalGuide(inner));
}

pages['profile'] = renderProfileScreen;

export function bindProfileScreen() {
  const editBtn = document.getElementById('btn-edit-profile');
  if (editBtn) editBtn.addEventListener('click', () => { state.profile.editing = !state.profile.editing; state.profile.savedMessage = ''; render(); });
  const profileForm = document.getElementById('profile-form');
  if (profileForm) profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = document.getElementById('profile-name').value.trim(), a = document.getElementById('profile-age').value.trim();
    const b = document.getElementById('profile-birthdate').value.trim();
    if (n) state.profile.name = n; if (a) state.profile.age = a;
    if (b) state.profile.birthdate = b;
    state.profile.gender = document.getElementById('profile-gender').value;
    state.profile.editing = false; state.profile.savedMessage = 'Saving...'; saveStore(); render();
    const saved = await saveProfileToServer();
    state.profile.savedMessage = saved ? 'Profile changes saved!' : 'Profile saved on this device only.';
    saveStore(); render();
  });
}
binders['profile'] = bindProfileScreen;
