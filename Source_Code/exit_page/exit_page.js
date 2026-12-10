/* EchoVoice — Exit page. */
import { pages, renderInterfaceWithExternalGuide, renderTopNav, shell } from '../core.js';

function renderExitScreen() {
  const inner = `
    <div class="max-w-md mx-auto text-center py-8 px-4 rounded-3xl bg-amber-50/80 border-2 border-amber-200 my-2">
      <h1 id="exit-page-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-2">EXIT</h1>
      <p class="text-base sm:text-lg font-medium text-slate-700 mb-7">Are you sure you want to log out?</p>
      <div class="grid grid-cols-2 gap-4">
        <button type="button" data-action="go-home" class="btn-tactile py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Cancel</button>
        <button type="button" data-action="confirm-logout" class="btn-tactile py-3.5 px-5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-base shadow-tactile">Logout</button>
      </div>
    </div>`;
  return shell('exit-page-heading', 'border-amber-100', renderTopNav(''), renderInterfaceWithExternalGuide(inner, { boardBorder: 'border-amber-200' }));
}

pages['exit'] = renderExitScreen;
