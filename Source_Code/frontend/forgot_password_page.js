/* EchoVoice — Forgot password page (request a code, then set a new password). */
import {
  binders, escapeHtml, forgotPassword, inputCls, pages, render,
  renderInterfaceWithExternalGuide, renderLogo, resetPassword, shell,
  showToast,
} from './core.js';

let resetEmail = null;
let resetComplete = false;

function startResendCountdown(button, seconds) {
  if (!button) return;
  let left = Math.max(1, Number(seconds) || 60);
  button.disabled = true;
  const tick = () => {
    if (!document.body.contains(button)) { clearInterval(timer); return; }
    if (left <= 0) {
      clearInterval(timer);
      button.disabled = false;
      button.textContent = 'Resend code';
      return;
    }
    button.textContent = `Resend in ${left}s`;
    left -= 1;
  };
  let timer = null;
  tick();
  timer = setInterval(tick, 1000);
}

function emailForm() {
  return `
    <form id="forgot-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div class="flex items-center gap-2">
        <span class="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-900 text-xs font-bold">Step 1 of 2</span>
        <span class="text-xs font-semibold text-slate-500">Find your account</span>
      </div>
      <div id="forgot-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div><label for="forgot-email" class="block text-sm font-bold text-slate-800 mb-1.5">Email</label>
        <input id="forgot-email" type="email" autocomplete="email" placeholder="parent@example.com" class="${inputCls}" /></div>
      <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">We will email a 6-digit reset code. For your privacy, the same confirmation appears whether or not that email is registered.</p>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="button" data-action="go-login" class="btn-tactile py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Cancel</button>
        <button type="submit" id="forgot-submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Send code</button>
      </div>
    </form>`;
}

function resetForm(email) {
  return `
    <form id="reset-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div class="flex items-center gap-2">
        <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">Step 2 of 2</span>
        <span class="text-xs font-semibold text-slate-500">Set a new password</span>
      </div>
      <div class="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-950 leading-relaxed">
        If an account exists for <strong class="break-all">${escapeHtml(email)}</strong>, a reset code is on its way.
        It expires in 10 minutes.
      </div>
      <div id="reset-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div><label for="reset-code" class="block text-sm font-bold text-slate-800 mb-1.5">Reset code</label>
        <input id="reset-code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="123456" class="${inputCls} text-center text-2xl font-bold tracking-[0.55em]" /></div>
      <div><label for="reset-password" class="block text-sm font-bold text-slate-800 mb-1.5">New password</label>
        <input id="reset-password" type="password" autocomplete="new-password" placeholder="At least 6 characters" class="${inputCls}" /></div>
      <div><label for="reset-confirm" class="block text-sm font-bold text-slate-800 mb-1.5">Confirm new password</label>
        <input id="reset-confirm" type="password" autocomplete="new-password" placeholder="Type it again" class="${inputCls}" /></div>
      <button type="submit" id="reset-submit" class="btn-tactile w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Update password</button>
      <div class="grid grid-cols-2 gap-3.5">
        <button type="button" id="reset-resend" class="btn-tactile py-3 px-4 rounded-2xl bg-indigo-100 hover:bg-indigo-200 text-indigo-950 font-bold text-sm border-2 border-indigo-300">Resend code</button>
        <button type="button" id="reset-other-email" class="btn-tactile py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm border-2 border-slate-300">Use another email</button>
      </div>
      <p class="text-xs sm:text-sm text-slate-600 text-center">Remembered it? <button type="button" data-action="go-login" class="font-bold text-indigo-700 underline">Log in</button></p>
    </form>`;
}

function successCard() {
  return `
    <div class="max-w-md mx-auto text-center space-y-4 py-2">
      <div class="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl" aria-hidden="true">✅</div>
      <p class="text-base sm:text-lg font-semibold text-slate-800">Your password has been updated.</p>
      <p class="text-sm text-slate-600">Log in with the new password. Any other device that was signed in has been logged out.</p>
      <button type="button" data-action="go-login" class="btn-tactile w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-tactile">Back to login</button>
    </div>`;
}

function renderForgotScreen() {
  let inner = emailForm();
  let title = 'Forgot Password';
  let bubbleTitle = 'Need a new password?';
  let bubbleSubtitle = 'Tell me your email and I will send a secret code.';
  if (resetComplete) {
    inner = successCard();
    title = 'Password Updated';
    bubbleTitle = 'All set!';
    bubbleSubtitle = 'Your new password is ready. I will see you at login.';
  } else if (resetEmail) {
    inner = resetForm(resetEmail);
    title = 'Reset Password';
    bubbleTitle = 'Check your email!';
    bubbleSubtitle = 'Type the six numbers and choose a new password.';
  }
  return shell(
    'forgot-heading',
    'border-indigo-100',
    `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="forgot-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">${title}</h1></div>`,
    renderInterfaceWithExternalGuide(inner, {
      boardBorder: 'border-indigo-200',
      bubbleTitle,
      bubbleSubtitle,
    }),
  );
}

pages['forgot'] = renderForgotScreen;

function bindEmailStep() {
  const form = document.getElementById('forgot-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('forgot-error');
    const submit = document.getElementById('forgot-submit');
    const email = document.getElementById('forgot-email').value.trim();
    const fail = (message) => {
      if (errorBox) { errorBox.textContent = message; errorBox.classList.remove('hidden'); }
    };
    if (errorBox) errorBox.classList.add('hidden');
    if (!email) { fail('Enter the email you used to sign up.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Sending...'; }
    try {
      const result = await forgotPassword({ email });
      resetEmail = email;
      showToast((result && result.message) || 'If an account exists for that email, a reset code has been sent.');
      render();
    } catch (err) {
      fail(err.message || 'Could not request a reset code. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Send code'; }
    }
  });
}

function bindResetStep(email) {
  const form = document.getElementById('reset-form');
  if (!form) return;
  const errorBox = document.getElementById('reset-error');
  const codeInput = document.getElementById('reset-code');
  const fail = (message) => {
    if (errorBox) { errorBox.textContent = message; errorBox.classList.remove('hidden'); }
  };
  if (codeInput) {
    codeInput.addEventListener('input', () => {
      codeInput.value = codeInput.value.replace(/\D+/g, '').slice(0, 6);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submit = document.getElementById('reset-submit');
    const code = (codeInput && codeInput.value) || '';
    const password = document.getElementById('reset-password').value;
    const confirm = document.getElementById('reset-confirm').value;
    if (errorBox) errorBox.classList.add('hidden');
    if (!/^\d{6}$/.test(code)) { fail('Enter the 6-digit code from the email.'); return; }
    if (password.length < 6) { fail('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { fail('The two passwords do not match.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Updating...'; }
    try {
      await resetPassword({ email, code, password });
      resetEmail = null;
      resetComplete = true;
      showToast('Password updated. Please log in.');
      render();
    } catch (err) {
      fail(err.message || 'That code did not work. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Update password'; }
    }
  });

  const resend = document.getElementById('reset-resend');
  if (resend) {
    startResendCountdown(resend, 60);
    resend.addEventListener('click', async () => {
      resend.disabled = true;
      resend.textContent = 'Sending...';
      try {
        const result = await forgotPassword({ email });
        showToast((result && result.message) || 'A new code has been sent.');
        startResendCountdown(resend, (result && result.resend_after) || 60);
      } catch (err) {
        resend.disabled = false;
        resend.textContent = 'Resend code';
        showToast(err.message || 'Could not resend the code yet. Please try again.');
      }
    });
  }

  const other = document.getElementById('reset-other-email');
  if (other) {
    other.addEventListener('click', () => {
      resetEmail = null;
      render();
    });
  }
}

export function bindForgotScreen() {
  if (resetComplete) return;
  if (resetEmail) bindResetStep(resetEmail);
  else bindEmailStep();
}
binders['forgot'] = bindForgotScreen;
