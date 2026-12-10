/* EchoVoice — Category / Word list page. */
import { WORDS, binders, navigateTo, pages, renderInterfaceWithExternalGuide, renderTopNav, screenContainer, shell, state } from '../core.js';

function renderAnimalsScreen() {
  const catWords = WORDS.filter((w) => w.category === state.selectedCategory);
  const done = new Set(state.attempts.map((a) => a.wordId));
  const cards = catWords.map((item) => `
    <button type="button" data-word-id="${item.id}" class="btn-tactile group relative p-4 rounded-3xl border-2 ${item.bgClass} shadow-card flex flex-col items-center justify-center text-center gap-2 min-h-[136px]">
      ${done.has(item.id) ? '<span class="absolute top-2 left-3 text-lg" aria-label="Practiced">⭐</span>' : ''}
      <span class="text-4xl sm:text-5xl group-hover:scale-110 transition-transform" aria-hidden="true">${item.emoji}</span>
      <span class="font-display text-lg sm:text-xl font-bold text-slate-900">${item.word}</span>
      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${item.badgeClass}">${item.phonetic}</span></button>`).join('');
  const inner = `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div><h1 id="animals-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">${state.selectedCategory}</h1><p class="text-sm font-medium text-slate-600">Pick a card to learn and try to speak</p></div>
        <span class="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold border border-amber-300">${catWords.length} Cards</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4 mb-5">${cards}</div>
      <div class="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/80">
        <button type="button" data-action="go-home" class="btn-tactile py-2.5 px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">← Back</button>
        <button type="button" id="btn-animals-next" class="btn-tactile py-2.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Next →</button>
      </div>
    </div>`;
  return shell('animals-heading', 'border-amber-100', renderTopNav(''), renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-amber-200' }));
}

pages['animals'] = renderAnimalsScreen;

export function bindAnimalsScreen() {
  screenContainer.querySelectorAll('[data-word-id]').forEach((btn) => btn.addEventListener('click', () => { state.selectedWordId = btn.getAttribute('data-word-id'); navigateTo('word-detail'); }));
  const an = document.getElementById('btn-animals-next');
  if (an) an.addEventListener('click', () => { const cw = WORDS.filter((w) => w.category === state.selectedCategory); state.selectedWordId = cw.length ? cw[0].id : WORDS[0].id; navigateTo('word-detail'); });
}
binders['animals'] = bindAnimalsScreen;
