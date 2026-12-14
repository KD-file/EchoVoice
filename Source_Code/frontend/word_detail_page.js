/* EchoVoice — Word practice page. */
import { binders, escapeHtml, getSelectedWord, pages, pauseMusicForRecording, prepareMicrophone, renderInterfaceWithExternalGuide, renderTopNav, shell, speakWord, startRecordingAttempt, state } from './core.js';

function renderWordDetailScreen() {
  const w = getSelectedWord();
  const listening = state.practiceState === 'listening';
  const processing = state.practiceState === 'processing';
  const status = processing
    ? `<div class="w-full px-4 py-3 rounded-2xl bg-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2.5 listening-pulse"><span class="text-lg">⏳</span><span>Checking what I heard...</span></div>`
    : listening
      ? `<div class="w-full px-4 py-3 rounded-2xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2.5 listening-pulse"><span class="text-lg">🎙️</span><span>Listening... Say "${w.word}" now!</span></div>`
      : `<div class="w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm text-center">Tap <strong>Hear</strong> to listen, then tap <strong>Try</strong> and speak!</div>`;
  const inner = `
    <div>
      <div class="flex items-center justify-between gap-2 mb-4">
        <button type="button" data-action="go-animals" class="btn-tactile px-4 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-sm border border-amber-200">← Back</button>
        <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Word Practice</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div class="md:col-span-5 flex flex-col items-center justify-center p-5 rounded-3xl ${w.bgClass} border-2 text-center">
          <div class="text-6xl sm:text-7xl mb-2.5 select-none" aria-hidden="true">${w.emoji}</div>
          <h1 id="word-detail-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900 break-words leading-tight">${w.word}</h1>
        </div>
        <div class="md:col-span-7 flex flex-col space-y-4">
          <div><span class="inline-block text-xs font-extrabold uppercase tracking-wider text-indigo-700 mb-1">Description</span><p class="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">${escapeHtml(w.description)}</p></div>
          <div class="p-3.5 rounded-2xl bg-white border-2 border-indigo-100 flex items-center justify-between gap-3">
            <div class="min-w-0"><span class="text-xs font-bold uppercase tracking-wider text-slate-500 block">Phonetic Guide</span><span class="font-display text-xl sm:text-2xl font-bold text-indigo-900 tracking-wide break-words">${w.phonetic}</span></div>
            <span class="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-bold text-center shrink-0 max-w-[45%]">Say: "${w.word}"</span>
          </div>
          <div aria-live="polite">${status}</div>
          <div class="grid grid-cols-2 gap-3.5">
            <button type="button" id="btn-hear-word" class="btn-tactile py-3.5 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-base sm:text-lg shadow-tactile flex items-center justify-center gap-2"><span aria-hidden="true">🔊</span><span>Hear</span></button>
            <button type="button" id="btn-try-word" class="btn-tactile py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base sm:text-lg shadow-tactile flex items-center justify-center gap-2 disabled:opacity-60" ${processing ? 'disabled' : ''}><span aria-hidden="true">🎤</span><span>${processing ? 'Checking...' : listening ? 'Listening...' : 'Try'}</span></button>
          </div>
        </div>
      </div>
    </div>`;
  return shell('word-detail-heading', 'border-indigo-100', renderTopNav(''), renderInterfaceWithExternalGuide(inner));
}

pages['word-detail'] = renderWordDetailScreen;

export function bindWordDetailScreen() {
  // Open the microphone now, while the child is still looking at the word, so
  // tapping "Try" records on the first frame instead of waiting for the device.
  prepareMicrophone().catch(() => {});
  const hear = document.getElementById('btn-hear-word');
  // "Hear" must say the target word only. Reading the description at the same
  // time made it impossible to hear the pronunciation being practised.
  if (hear) hear.addEventListener('click', () => { const w = getSelectedWord(); speakWord(w.word, w.soundCue); });
  const tryBtn = document.getElementById('btn-try-word');
  if (tryBtn) tryBtn.addEventListener('click', () => {
    if (state.practiceState === 'listening' || state.practiceState === 'processing') return;
    // Stop the music the instant "Try" is tapped; startRecordingAttempt keeps
    // it off until the child finishes the word, then resumes it.
    pauseMusicForRecording();
    startRecordingAttempt();
  });
}
binders['word-detail'] = bindWordDetailScreen;
