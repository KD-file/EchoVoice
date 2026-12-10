/* EchoVoice — Practice feedback page. */
import { WORDS, binders, getGuideInfo, getSelectedWord, navigateTo, pages, renderInterfaceWithExternalGuide, renderTopNav, shell, state } from '../core.js';

function renderFeedbackScreen() {
  const w = getSelectedWord();
  const guide = getGuideInfo();
  const att = state.lastAttempt || { stars: 3, accuracy: 100 };
  const heading = att.stars === 3 ? 'Very Good!' : att.stars === 2 ? 'Good Job!' : 'Nice Try!';
  const starHtml = [1, 2, 3].map((n) => `<span class="star-pop-${n} ${n === 2 ? 'text-6xl sm:text-7xl -mt-3' : 'text-5xl sm:text-6xl'} drop-shadow-sm select-none ${n <= att.stars ? '' : 'grayscale opacity-30'}" aria-hidden="true">⭐</span>`).join('');
  const inner = `
    <div class="text-center py-4">
      <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-950 font-bold text-xs uppercase tracking-wider mb-4"><span>${w.emoji}</span><span>Word Completed: ${w.word}</span></div>
      <div class="flex items-center justify-center gap-3 sm:gap-5 my-3" aria-label="${att.stars} out of 3 stars earned">${starHtml}</div>
      <h1 id="feedback-heading" class="font-display text-4xl sm:text-5xl font-bold text-indigo-950 mt-3 mb-2">${heading}</h1>
      <p class="text-base sm:text-lg font-medium text-slate-700 mb-7 max-w-md mx-auto">${guide.name} is proud of you! Your <strong class="text-indigo-700">"${w.word}"</strong> scored ${att.accuracy}% and earned +${att.stars} ${att.stars === 1 ? 'star' : 'stars'}.</p>
      <div class="grid grid-cols-2 gap-4 max-w-sm mx-auto">
        <button type="button" data-action="go-word-detail" class="btn-tactile py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Back</button>
        <button type="button" id="btn-feedback-next" class="btn-tactile py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Next →</button>
      </div>
    </div>`;
  return shell('feedback-heading', 'border-amber-200', renderTopNav(''), renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-amber-200' }), 'shadow-float');
}

pages['feedback'] = renderFeedbackScreen;

export function bindFeedbackScreen() {
  const fn = document.getElementById('btn-feedback-next');
  if (fn) fn.addEventListener('click', () => {
    const i = WORDS.findIndex((w) => w.id === state.selectedWordId);
    state.selectedWordId = WORDS[(i + 1) % WORDS.length].id; navigateTo('word-detail');
  });
}
binders['feedback'] = bindFeedbackScreen;
