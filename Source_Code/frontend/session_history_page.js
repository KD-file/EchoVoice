/* EchoVoice — Session History page. */
import { binders, clearAttemptsOnServer, confirmAction, escapeHtml, pages, render, renderInterfaceWithExternalGuide, renderTopNav, saveStore, shell, showToast, state, wordName } from './core.js';

function renderHistoryScreen() {
  const rows = [...state.attempts].reverse().map((a) => {
    const time = new Date(a.ts).toLocaleTimeString();
    const accColor = a.accuracy >= 78 ? 'text-emerald-700' : a.accuracy >= 52 ? 'text-amber-700' : 'text-rose-700';
    return `<tr class="border-b border-slate-200/80">
      <td class="py-2 px-3 font-bold text-slate-900">${escapeHtml(wordName(a.wordId))}</td>
      <td class="py-2 px-3 text-slate-700">${a.accuracy}%</td>
      <td class="py-2 px-3 text-slate-700">${a.stars} ⭐</td>
      <td class="py-2 px-3 text-xs text-slate-500">${time}</td>
    </tr>`;
  }).join('');
  const inner = `
    <div>
      <div class="flex items-center justify-between gap-3 mb-5">
        <div><h1 id="history-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">SESSION HISTORY</h1><p class="text-sm sm:text-base font-medium text-slate-600">Every practice attempt you've made</p></div>
        <div class="flex gap-2">
          <button type="button" id="btn-clear-history" class="btn-tactile py-2.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-sm border-2 border-rose-200">Clear All</button>
          <button type="button" data-action="go-home" class="btn-tactile px-4 py-2 rounded-2xl bg-white hover:bg-indigo-50 text-indigo-800 font-bold text-sm border-2 border-indigo-200">← Home</button>
        </div>
      </div>
      ${state.attempts.length ? `
      <div class="overflow-x-auto rounded-3xl border-2 border-slate-200/90 bg-white">
        <table class="w-full text-sm">
          <thead class="bg-indigo-50 text-indigo-900">
            <tr>
              <th class="py-3 px-3 text-left font-bold">Word</th>
              <th class="py-3 px-3 text-left font-bold">Accuracy</th>
              <th class="py-3 px-3 text-left font-bold">Stars</th>
              <th class="py-3 px-3 text-left font-bold">Time</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="text-xs text-slate-500 mt-3">${state.attempts.length} attempt${state.attempts.length === 1 ? '' : 's'} recorded.</p>
      ` : `<div class="p-6 rounded-3xl bg-slate-50 border-2 border-slate-200 text-center text-slate-600 font-medium">No attempts recorded yet. Practice some words first!</div>`}
    </div>`;
  return shell('history-heading', 'border-indigo-100/80', renderTopNav(''), renderInterfaceWithExternalGuide(inner));
}

pages['history'] = renderHistoryScreen;

export function bindHistoryScreen() {
  const ch = document.getElementById('btn-clear-history');
  if (ch) ch.addEventListener('click', async () => {
    if (!state.attempts.length) { showToast('There is no history to clear yet.'); return; }
    const ok = await confirmAction({
      title: 'Clear all history?',
      message: `This deletes all ${state.attempts.length} practice attempt${state.attempts.length === 1 ? '' : 's'} from your account. This cannot be undone.`,
      confirmLabel: 'Clear history',
      tone: 'danger',
      icon: '🗑️',
    });
    if (!ok) return;
    const cleared = await clearAttemptsOnServer();
    state.attempts = []; state.lastAttempt = null; saveStore(); render();
    showToast(cleared ? 'Session history cleared.' : 'Cleared here, but the server could not be reached.');
  });
}
binders['history'] = bindHistoryScreen;
