/* EchoVoice — Summary Report page. */
import { WORDS, attemptsOn, avg, binders, clearAttemptsOnServer, computeStreak, confirmAction, dayKey, escapeHtml, exportCsv, generateChildReportPDF, generateClinicianReportPDF, keyOffset, pages, render, renderInterfaceWithExternalGuide, renderTopNav, saveStore, shell, showToast, state, wordName } from './core.js';

/* REPORT — the game's summary (attempts, unique words, accuracy, WER, PER, best word) + daily + weekly */
function dayCard(label, off, tone) {
  const list = attemptsOn(off);
  const uniq = [...new Set(list.map((a) => a.wordId))];
  const pct = Math.round((uniq.length / WORDS.length) * 100);
  const t = { emerald: ['bg-emerald-50/90 border-emerald-200', 'text-emerald-950', 'bg-emerald-600', 'text-emerald-900', 'bg-emerald-200/80'], sky: ['bg-sky-50/90 border-sky-200', 'text-sky-950', 'bg-sky-600', 'text-sky-900', 'bg-sky-200/80'] }[tone];
  const msg = !list.length ? 'No practice yet. Say a few words!' : `Practiced: ${uniq.map(wordName).join(', ')} • ${pct >= 100 ? 'All words done!' : 'Great effort!'}`;
  return `
    <div class="p-4 sm:p-5 rounded-3xl ${t[0]} border-2">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="font-display text-lg font-bold ${t[1]}">Daily Report: ${label}</span>
        <span class="px-3 py-1 rounded-full ${t[2]} text-white text-xs font-bold">${uniq.length} / ${WORDS.length} Words</span>
      </div>
      <p class="text-sm font-medium ${t[3]} mb-3">${escapeHtml(msg)}</p>
      <div class="w-full h-3.5 rounded-full ${t[4]} overflow-hidden" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${label} practice progress"><div class="h-full ${t[2]} rounded-full" style="width:${pct}%"></div></div>
      ${list.length ? `<p class="text-xs font-semibold ${t[3]} mt-2">${list.length} ${list.length === 1 ? 'try' : 'tries'} • ${'⭐'.repeat(Math.round(avg(list, 'stars')))} average</p>` : ''}
    </div>`;
}

function renderReportScreen() {
  const all = state.attempts;
  const uniqueAll = new Set(all.map((a) => a.wordId)).size;
  const perWord = {};
  all.forEach((a) => { (perWord[a.wordId] = perWord[a.wordId] || []).push(a.accuracy); });
  let best = '—', bestAcc = -1;
  Object.entries(perWord).forEach(([id, accs]) => { const m = accs.reduce((x, y) => x + y, 0) / accs.length; if (m > bestAcc) { bestAcc = m; best = wordName(id); } });
  const stat = (icon, val, label) => `<div class="p-3 rounded-2xl bg-white border border-indigo-200 text-center"><div class="text-lg" aria-hidden="true">${icon}</div><div class="font-display text-xl sm:text-2xl font-bold text-indigo-800">${val}</div><div class="text-xs font-semibold text-slate-600">${label}</div></div>`;

  const weekKeys = []; for (let i = 6; i >= 0; i--) weekKeys.push(keyOffset(i));
  const week = all.filter((a) => weekKeys.includes(dayKey(new Date(a.ts))));
  const weekStars = week.reduce((s, a) => s + a.stars, 0);
  const clarity = week.length ? Math.round(avg(week, 'accuracy')) : null;
  const counts = weekKeys.map((k) => week.filter((a) => dayKey(new Date(a.ts)) === k).length);
  const maxC = Math.max(1, ...counts);
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const bars = weekKeys.map((k, i) => { const [y, m, d] = k.split('-').map(Number); return `<div class="flex-1 flex flex-col items-center justify-end h-full text-xs font-semibold text-slate-600" title="${counts[i]} tries"><div class="w-full max-w-[34px] rounded-t-lg bg-indigo-500" style="height:${Math.max(4, Math.round((counts[i] / maxC) * 64))}px"></div><span class="mt-1">${wd[new Date(y, m - 1, d).getDay()]}</span></div>`; }).join('');

  const inner = `
    <div>
      <div class="flex items-center justify-between gap-3 mb-5">
        <div><h1 id="report-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">REPORT</h1><p class="text-sm sm:text-base font-medium text-slate-600">Summary, Daily Report &amp; Weekly Progress</p></div>
        <button type="button" data-action="go-home" class="btn-tactile px-4 py-2 rounded-2xl bg-white hover:bg-indigo-50 text-indigo-800 font-bold text-sm border-2 border-indigo-200">← Home</button>
      </div>
      <div class="space-y-4">
        <div class="p-4 sm:p-5 rounded-3xl bg-indigo-50/90 border-2 border-indigo-200">
          <div class="flex items-center justify-between gap-2 mb-3"><span class="font-display text-lg font-bold text-indigo-950">Summary</span><span class="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold">All time</span></div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${stat('📝', all.length, 'Total Attempts')}${stat('🔤', uniqueAll, 'Unique Words')}${stat('✅', all.length ? avg(all, 'accuracy').toFixed(1) + '%' : '—', 'Avg Accuracy')}
            ${stat('🎯', all.length ? avg(all, 'wer').toFixed(1) + '%' : '—', 'Avg Word Error Rate')}${stat('🔬', all.length ? avg(all, 'per').toFixed(1) + '%' : '—', 'Avg Phoneme Error Rate')}${stat('⭐', escapeHtml(best), 'Best Word')}
          </div>
        </div>
        ${dayCard('Today', 0, 'emerald')}
        ${dayCard('Yesterday', 1, 'sky')}
        <div class="p-4 sm:p-5 rounded-3xl bg-purple-50/90 border-2 border-purple-200">
          <div class="flex items-center justify-between gap-2 mb-3"><span class="font-display text-lg font-bold text-purple-950">Weekly Report</span><span class="px-3 py-1 rounded-full bg-purple-600 text-white text-xs font-bold">${computeStreak()}-Day Streak 🔥</span></div>
          <div class="grid grid-cols-3 gap-2.5 text-center">
            <div class="p-3 rounded-2xl bg-white border border-purple-200"><div class="font-display text-xl sm:text-2xl font-bold text-indigo-700">${week.length}</div><div class="text-xs font-semibold text-slate-600">Words Spoken</div></div>
            <div class="p-3 rounded-2xl bg-white border border-purple-200"><div class="font-display text-xl sm:text-2xl font-bold text-amber-600">${weekStars} ⭐</div><div class="text-xs font-semibold text-slate-600">Stars Earned</div></div>
            <div class="p-3 rounded-2xl bg-white border border-purple-200"><div class="font-display text-xl sm:text-2xl font-bold text-emerald-700">${clarity === null ? '—' : clarity + '%'}</div><div class="text-xs font-semibold text-slate-600">Clarity Score</div></div>
          </div>
          <div class="mt-3 flex items-end gap-2 h-24 bg-white rounded-2xl border border-purple-200 p-3" role="img" aria-label="Tries per day this week">${bars}</div>
        </div>
        <div class="flex flex-wrap gap-3">
          <button type="button" id="btn-child-pdf" class="btn-tactile py-2.5 px-5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-sm border-2 border-amber-200">🧒 Child Report (PDF)</button>
          <button type="button" id="btn-clinician-pdf" class="btn-tactile py-2.5 px-5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-sm border-2 border-indigo-200">🩺 Clinician Report (PDF)</button>
          <button type="button" id="btn-export-csv" class="btn-tactile py-2.5 px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm border-2 border-slate-300">📥 Export session data (CSV)</button>
          <button type="button" id="btn-clear-data" class="btn-tactile py-2.5 px-5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-sm border-2 border-rose-200">Clear practice data</button>
        </div>
      </div>
    </div>`;
  return shell('report-heading', 'border-indigo-100/80', renderTopNav('report'), renderInterfaceWithExternalGuide(inner));
}

pages['report'] = renderReportScreen;

export function bindReportScreen() {
  // Downloads write a file to the device and clearing deletes saved work, so
  // each action asks first. With no attempts the generators already explain
  // why there is nothing to export, so that path skips the dialog.
  const csv = document.getElementById('btn-export-csv');
  if (csv) csv.addEventListener('click', async () => {
    if (!state.attempts.length) { exportCsv(); return; }
    if (await confirmAction({
      title: 'Download session data?',
      message: 'A CSV file with every practice attempt will be saved to this device.',
      confirmLabel: 'Download CSV',
      icon: '📥',
    })) exportCsv();
  });
  const cp = document.getElementById('btn-child-pdf');
  if (cp) cp.addEventListener('click', async () => {
    if (!state.attempts.length) { generateChildReportPDF(); return; }
    if (await confirmAction({
      title: 'Download child report?',
      message: 'A child-friendly PDF summary will be saved to this device.',
      confirmLabel: 'Download PDF',
      icon: '🧒',
    })) generateChildReportPDF();
  });
  const clp = document.getElementById('btn-clinician-pdf');
  if (clp) clp.addEventListener('click', async () => {
    if (!state.attempts.length) { generateClinicianReportPDF(); return; }
    if (await confirmAction({
      title: 'Download clinician report?',
      message: 'A detailed PDF report for a clinician will be saved to this device.',
      confirmLabel: 'Download PDF',
      icon: '🩺',
    })) generateClinicianReportPDF();
  });
  const clr = document.getElementById('btn-clear-data');
  if (clr) clr.addEventListener('click', async () => {
    if (!state.attempts.length) { showToast('There is no practice data to clear yet.'); return; }
    const ok = await confirmAction({
      title: 'Clear practice data?',
      message: `This deletes all ${state.attempts.length} saved attempt${state.attempts.length === 1 ? '' : 's'} and empties your reports. This cannot be undone.`,
      confirmLabel: 'Clear data',
      tone: 'danger',
      icon: '🗑️',
    });
    if (!ok) return;
    const cleared = await clearAttemptsOnServer();
    state.attempts = []; state.lastAttempt = null; saveStore(); render();
    showToast(cleared ? 'Practice data cleared.' : 'Cleared here, but the server could not be reached.');
  });
}
binders['report'] = bindReportScreen;
