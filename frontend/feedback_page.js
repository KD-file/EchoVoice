/* EchoVoice — Practice feedback page. */
import { WORDS, binders, escapeHtml, getGuideInfo, getSelectedWord, navigateTo, pages, renderInterfaceWithExternalGuide, renderTopNav, shell, state } from './core.js';

function renderFeedbackScreen() {
  const w = getSelectedWord();
  const guide = getGuideInfo();
  const att = state.lastAttempt || { stars: 3, accuracy: 100 };
  const heard = String(att.heard || '').trim();
  const retry = att.stars === 0;
  const heading = att.stars === 3 ? 'Very Good!' : att.stars === 2 ? 'Good Job!' : att.stars === 1 ? 'Nice Try!' : "Let's Try Again!";
  const starHtml = [1, 2, 3].map((n) => `<span class="star-pop-${n} ${n === 2 ? 'text-6xl sm:text-7xl -mt-3' : 'text-5xl sm:text-6xl'} drop-shadow-sm select-none ${n <= att.stars ? '' : 'grayscale opacity-30'}" aria-hidden="true">⭐</span>`).join('');
  const badge = retry
    ? `<div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-100 text-rose-950 font-bold text-xs uppercase tracking-wider mb-4"><span>${w.emoji}</span><span>Word Attempt: ${w.word}</span></div>`
    : `<div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-950 font-bold text-xs uppercase tracking-wider mb-4"><span>${w.emoji}</span><span>Word Completed: ${w.word}</span></div>`;
  const message = retry
    ? `I heard <strong class="text-rose-700">"${escapeHtml(heard || 'nothing clear')}"</strong>. Let's listen to the word once more, then try saying <strong class="text-indigo-700">"${w.word}"</strong> slowly and clearly.`
    : `${guide.name} is proud of you! Your <strong class="text-indigo-700">"${w.word}"</strong> scored ${att.accuracy}% and earned +${att.stars} ${att.stars === 1 ? 'star' : 'stars'}.`;
  const heardLine = heard && !retry
    ? `<p class="text-xs font-medium text-slate-500 mb-5">I heard: "${escapeHtml(heard)}"</p>`
    : '';
  const inner = `
    <div class="text-center py-4">
      ${badge}
      <div class="flex items-center justify-center gap-3 sm:gap-5 my-3" aria-label="${att.stars} out of 3 stars earned">${starHtml}</div>
      <h1 id="feedback-heading" class="font-display text-4xl sm:text-5xl font-bold text-indigo-950 mt-3 mb-2">${heading}</h1>
      <p class="text-base sm:text-lg font-medium text-slate-700 mb-2 max-w-md mx-auto">${message}</p>
      ${heardLine}
      <div class="grid grid-cols-2 gap-4 max-w-sm mx-auto">
        <button type="button" data-action="go-word-detail" class="btn-tactile py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Back</button>
        ${retry
          ? `<button type="button" id="btn-feedback-retry" class="btn-tactile py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile">Try Again →</button>`
          : `<button type="button" id="btn-feedback-next" class="btn-tactile py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Next →</button>`}
      </div>
    </div>`;
  return shell('feedback-heading', 'border-amber-200', renderTopNav(''), renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-amber-200' }), 'shadow-float');
}

pages['feedback'] = renderFeedbackScreen;

export function bindFeedbackScreen() {
  const retry = document.getElementById('btn-feedback-retry');
  if (retry) retry.addEventListener('click', () => navigateTo('word-detail'));
  const fn = document.getElementById('btn-feedback-next');
  if (fn) fn.addEventListener('click', () => {
    const i = WORDS.findIndex((w) => w.id === state.selectedWordId);
    state.selectedWordId = WORDS[(i + 1) % WORDS.length].id; navigateTo('word-detail');
  });
}
binders['feedback'] = bindFeedbackScreen;
