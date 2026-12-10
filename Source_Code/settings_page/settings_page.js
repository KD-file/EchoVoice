/* EchoVoice — Settings page. */
import { binders, chime, pages, render, renderInterfaceWithExternalGuide, renderTopNav, saveStore, shell, showToast, speakWord, startMusic, state, stopMusic } from '../core.js';

function toggleRow(id, title, sub, on, onColor) {
  return `
    <div class="p-4 sm:p-5 rounded-3xl bg-white border-2 border-slate-200/90 flex items-center justify-between gap-4">
      <div><div class="font-display text-lg sm:text-xl font-bold text-slate-900">${title}</div><div class="text-xs sm:text-sm font-medium text-slate-600">${sub}</div></div>
      <button type="button" id="${id}" role="switch" aria-checked="${on}" aria-label="${title} ${on ? 'on' : 'off'}"
        class="btn-tactile relative inline-flex items-center w-28 h-12 rounded-full p-1.5 border-2 transition ${on ? onColor + ' justify-end' : 'bg-slate-300 border-slate-400 justify-start'}">
        <span class="px-3 text-xs font-extrabold uppercase tracking-wider ${on ? 'text-white mr-auto' : 'text-slate-700 ml-auto'}">${on ? 'On' : 'Off'}</span>
        <span class="w-8 h-8 rounded-full bg-white shadow-md block"></span>
      </button>
    </div>`;
}

function renderSettingsScreen() {
  const { music, sound } = state.settings;
  const inner = `
    <div class="max-w-lg mx-auto">
      <h1 id="settings-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-5">SETTINGS</h1>
      <div class="space-y-4">
        ${toggleRow('toggle-music', '🎵 Music', 'Gentle background melody', music, 'bg-emerald-500 border-emerald-600')}
        ${toggleRow('toggle-sound', '🔊 Sound', 'Word pronunciation, guide voice &amp; chimes', sound, 'bg-indigo-600 border-indigo-700')}
      </div>
      <div class="mt-6 grid grid-cols-2 gap-4">
        <button type="button" data-action="go-home" class="btn-tactile py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Home</button>
        <button type="button" data-action="open-exit" class="btn-tactile py-3.5 px-5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-base border-2 border-rose-200">Logout</button>
      </div>
    </div>`;
  return shell('settings-heading', 'border-indigo-100/80', renderTopNav('settings'), renderInterfaceWithExternalGuide(inner));
}

pages['settings'] = renderSettingsScreen;

export function bindSettingsScreen() {
  const tm = document.getElementById('toggle-music');
  if (tm) tm.addEventListener('click', () => {
    state.settings.music = !state.settings.music;
    if (state.settings.music) startMusic(); else stopMusic();
    saveStore(); render(); showToast(`Music turned ${state.settings.music ? 'On' : 'Off'}.`);
  });
  const ts = document.getElementById('toggle-sound');
  if (ts) ts.addEventListener('click', () => {
    state.settings.sound = !state.settings.sound;
    if (!state.settings.sound && 'speechSynthesis' in window) speechSynthesis.cancel();
    saveStore(); render();
    if (state.settings.sound) { chime(); speakWord('Sound is on!'); } else showToast('Sound turned Off. Words and chimes are muted.');
  });
}
binders['settings'] = bindSettingsScreen;
