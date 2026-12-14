/* EchoVoice — Sign up page (step 1: details, step 2: email code). */
import {
  binders, escapeHtml, getVerificationTarget, inputCls, navigateTo, pages,
  render, renderInterfaceWithExternalGuide, renderLogo, requestSignup,
  resendVerification, setVerificationTarget, shell, showToast, state,
  verifyEmailCode,
} from './core.js';

let emailSendFailed = false;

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

function detailsForm() {
  return `
    <form id="signup-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div class="flex items-center gap-2">
        <span class="px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 text-xs font-bold">Step 1 of 2</span>
        <span class="text-xs font-semibold text-slate-500">Create your account</span>
      </div>
      <div id="signup-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div><label for="signup-email" class="block text-sm font-bold text-slate-800 mb-1.5">Email</label>
        <input id="signup-email" type="email" autocomplete="email" placeholder="parent@example.com" class="${inputCls}" /></div>
      <div><label for="signup-username" class="block text-sm font-bold text-slate-800 mb-1.5">Username</label>
        <input id="signup-username" type="text" autocomplete="username" placeholder="Choose a friendly username" class="${inputCls}" /></div>
      <div><label for="signup-password" class="block text-sm font-bold text-slate-800 mb-1.5">Password</label>
        <input id="signup-password" type="password" autocomplete="new-password" placeholder="At least 6 characters" class="${inputCls}" /></div>
      <div><label for="signup-confirm" class="block text-sm font-bold text-slate-800 mb-1.5">Confirm password</label>
        <input id="signup-confirm" type="password" autocomplete="new-password" placeholder="Type it again" class="${inputCls}" /></div>
      <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Next we will email you a 6-digit code. Entering it confirms the address belongs to you.</p>
      <div class="pt-2 grid grid-cols-2 gap-3.5">
        <button type="button" data-action="go-login" class="btn-tactile py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-base border-2 border-slate-300">Cancel</button>
        <button type="submit" id="signup-submit" class="btn-tactile py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Continue</button>
      </div>
    </form>`;
}

function verificationForm(target) {
  return `
    <form id="verify-form" class="max-w-md mx-auto space-y-4 py-2" novalidate>
      <div class="flex items-center gap-2">
        <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">Step 2 of 2</span>
        <span class="text-xs font-semibold text-slate-500">Confirm your email</span>
      </div>
      <div class="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-950 leading-relaxed">
        We sent a 6-digit code to <strong class="break-all">${escapeHtml(target.email)}</strong>.
        It expires in 10 minutes.
      </div>
      ${emailSendFailed ? `<div class="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-semibold text-amber-950">The code could not be emailed yet. Ask an adult to check the email settings, then tap <strong>Resend code</strong>.</div>` : ''}
      <div id="verify-error" role="alert" class="hidden rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-bold text-rose-900"></div>
      <div><label for="verify-code" class="block text-sm font-bold text-slate-800 mb-1.5">Verification code</label>
        <input id="verify-code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="123456" class="${inputCls} text-center text-2xl font-bold tracking-[0.55em]" /></div>
      <button type="submit" id="verify-submit" class="btn-tactile w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile disabled:opacity-60">Verify and continue</button>
      <div class="grid grid-cols-2 gap-3.5">
        <button type="button" id="resend-code" class="btn-tactile py-3 px-4 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-950 font-bold text-sm border-2 border-sky-300">Resend code</button>
        <button type="button" id="use-other-email" class="btn-tactile py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm border-2 border-slate-300">Use another email</button>
      </div>
      <p class="text-xs sm:text-sm text-slate-600 text-center">Already confirmed? <button type="button" data-action="go-login" class="font-bold text-indigo-700 underline">Log in</button></p>
    </form>`;
}

function renderSignupScreen() {
  const target = getVerificationTarget();
  const inner = target ? verificationForm(target) : detailsForm();
  const title = target ? 'Check your email' : 'Sign Up';
  return shell(
    'signup-heading',
    'border-sky-100',
    `<div class="text-center mb-4"><div class="mb-2 flex justify-center">${renderLogo('lg')}</div><h1 id="signup-heading" class="font-display text-2xl sm:text-3xl font-bold text-slate-900">${title}</h1></div>`,
    renderInterfaceWithExternalGuide(inner, {
      boardBorder: 'border-sky-200',
      bubbleTitle: target ? 'One last step!' : 'New friend!',
      bubbleSubtitle: target
        ? 'Type the six numbers from the email so I know it is really you.'
        : 'Pick a name and a secret password, then we will check your email.',
    }),
  );
}

pages['signup'] = renderSignupScreen;

function bindDetails() {
  const form = document.getElementById('signup-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('signup-error');
    const submit = document.getElementById('signup-submit');
    const email = document.getElementById('signup-email').value.trim();
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    const fail = (message) => {
      if (errorBox) { errorBox.textContent = message; errorBox.classList.remove('hidden'); }
    };
    if (errorBox) errorBox.classList.add('hidden');
    if (!email || !username || !password) { fail('Fill in your email, username and password.'); return; }
    if (password.length < 6) { fail('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { fail('The two passwords do not match.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Sending code...'; }
    try {
      const data = await requestSignup({ email, username, password });
      emailSendFailed = data.email_sent === false;
      setVerificationTarget({ email: data.email || email, username: data.username || username });
      showToast(data.email_sent === false
        ? 'Account created, but the email could not be sent yet.'
        : `We emailed a code to ${email}.`);
      render();
    } catch (err) {
      if (err.code === 'email_unverified') {
        const targetEmail = (err.data && err.data.detail && err.data.detail.email) || email;
        setVerificationTarget({ email: targetEmail, username });
        emailSendFailed = false;
        showToast('Enter the code we emailed you, or tap Resend code.');
        render();
        return;
      }
      fail(err.message || 'Could not create the account. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Continue'; }
    }
  });
}

function bindVerification(target) {
  const form = document.getElementById('verify-form');
  if (!form) return;
  const errorBox = document.getElementById('verify-error');
  const codeInput = document.getElementById('verify-code');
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
    const submit = document.getElementById('verify-submit');
    const code = (codeInput && codeInput.value) || '';
    if (errorBox) errorBox.classList.add('hidden');
    if (!/^\d{6}$/.test(code)) { fail('Enter the 6-digit code from the email.'); return; }
    if (submit) { submit.disabled = true; submit.textContent = 'Checking...'; }
    try {
      const data = await verifyEmailCode({ email: target.email, code });
      setVerificationTarget(null);
      emailSendFailed = false;
      showToast(`Email confirmed. Welcome, ${(data.profile && data.profile.name) || state.profile.name || target.username}!`);
      navigateTo('home');
    } catch (err) {
      fail(err.message || 'That code did not work. Please try again.');
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Verify and continue'; }
    }
  });

  const resend = document.getElementById('resend-code');
  if (resend) {
    // The backend just sent (or re-sent) a code, so start the same cooldown it
    // enforces instead of letting the child tap a button that will not send.
    startResendCountdown(resend, 60);
    resend.addEventListener('click', async () => {
      resend.disabled = true;
      resend.textContent = 'Sending...';
      try {
        const result = await resendVerification({ email: target.email });
        emailSendFailed = false;
        showToast((result && result.message) || 'A new code has been sent.');
        startResendCountdown(resend, (result && result.resend_after) || 60);
      } catch (err) {
        resend.disabled = false;
        resend.textContent = 'Resend code';
        showToast(err.message || 'Could not resend the code yet. Please try again.');
      }
    });
  }

  const other = document.getElementById('use-other-email');
  if (other) {
    other.addEventListener('click', () => {
      setVerificationTarget(null);
      emailSendFailed = false;
      render();
    });
  }
}

export function bindSignupScreen() {
  const target = getVerificationTarget();
  if (target) bindVerification(target);
  else bindDetails();
}
binders['signup'] = bindSignupScreen;
