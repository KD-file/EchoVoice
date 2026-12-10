/* EchoVoice — Home page. */
import { CATEGORIES, binders, navigateTo, pages, renderInterfaceWithExternalGuide, renderTopNav, screenContainer, shell, showToast, speakWord, state } from '../core.js';

function renderHomeScreen() {
  const cards = CATEGORIES.map((cat) => `
    <button type="button" data-category="${cat.id}" class="btn-tactile group p-4 sm:p-5 rounded-[1.75rem] border-2 ${cat.cardClass} shadow-card flex flex-col items-center justify-center text-center gap-2 min-h-[120px] sm:min-h-[136px]">
      <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${cat.iconBg} flex items-center justify-center text-3xl sm:text-4xl group-hover:scale-110 transition-transform" aria-hidden="true">${cat.emoji}</div>
      <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900">${cat.title}</h2></button>`).join('');
  const inner = `
    <div class="mb-4">
      <h1 id="home-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-wide">HOME</h1>
      <p class="text-sm sm:text-base font-bold text-slate-700 mt-0.5">Pick one category</p>
    </div>
    <div class="grid grid-cols-2 gap-3.5 sm:gap-5">${cards}</div>
    <div class="p-4 sm:p-5 rounded-3xl bg-white border-2 border-indigo-100 mt-5">
      <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 mb-2">Custom Word Practice</h2>
      <p class="text-xs sm:text-sm text-slate-600 mb-3">Type any word, then hear it and try saying it.</p>
      <div class="flex flex-wrap gap-2 items-center">
        <input type="text" id="customWordInput" placeholder="e.g. airplane" class="flex-1 min-w-[160px] px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 text-base font-medium" />
        <button type="button" id="btn-custom-word" class="btn-tactile py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-tactile">Say It Aloud</button>
        <button type="button" id="btn-custom-hear" class="btn-tactile py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm shadow-tactile">Hear It Again</button>
      </div>
    </div>`;
  return shell('home-heading', 'border-indigo-100/90', renderTopNav(''), renderInterfaceWithExternalGuide(inner));
}

pages['home'] = renderHomeScreen;

export function bindHomeScreen() {
  screenContainer.querySelectorAll('[data-category]').forEach((btn) => btn.addEventListener('click', () => {
    state.selectedCategory = btn.getAttribute('data-category');
    navigateTo('animals');
  }));
  const cw = document.getElementById('btn-custom-word');
  if (cw) cw.addEventListener('click', () => {
    const input = document.getElementById('customWordInput');
    const val = input ? input.value.trim() : '';
    if (!val) { showToast('Type a word first.'); return; }
    state.customWord = val; state.selectedWordId = 'custom';
    navigateTo('word-detail');
    setTimeout(() => speakWord(val), 250);
  });
  const chh = document.getElementById('btn-custom-hear');
  if (chh) chh.addEventListener('click', () => { if (state.customWord) speakWord(state.customWord); else showToast('Type a word first.'); });
}
binders['home'] = bindHomeScreen;
