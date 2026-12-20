// Free-preview form: 6 steps, each checked before moving on. Back keeps the answers (steps are only hidden).
// Without JavaScript all steps show and the browser's own required checks apply.
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('preview-form');
  if (!form) return;
  form.noValidate = true;

  // Name typed on the Home page hero arrives through sessionStorage, never the URL.
  try {
    const carried = sessionStorage.getItem('od-business-name');
    if (carried && !form.elements.business_name.value) form.elements.business_name.value = carried;
    sessionStorage.removeItem('od-business-name');
  } catch { /* storage blocked: start empty */ }

  // /preview/?need=check (or new, redesign, care, social) arrives with that choice made.
  const asked = new URLSearchParams(location.search).get('need');
  const preset = [...form.querySelectorAll('[data-need]')].find((r) => r.dataset.need === asked);
  if (preset) preset.checked = true;
  const need = () => form.querySelector('[data-need]:checked')?.dataset.need;
  if (need() === 'check') {
    document.querySelector('h1').textContent = 'Check my current site';
    document.querySelector('.band-lead').textContent = 'Six short questions, some optional. We look at your site and email you the top three things to fix within 2 business days.';
  }
  if (need() === 'care' || need() === 'social') {
    document.querySelector('h1').textContent = need() === 'care' ? 'Care for my current site' : 'Social media posts';
    document.querySelector('.band-lead').textContent = need() === 'care'
      ? 'Six short questions, some optional. We look at your site and reply by email.'
      : 'Coming in 2027. Six short questions, some optional. We keep your request and reply by email.';
  }
  // The send button says what the person asked for.
  const sendLabel = () => ({ check: 'Check my current site', care: 'Send my request', social: 'Send my request' })[need()] || 'Get my free preview';
  const needsLink = () => ['check', 'care'].includes(need());

  const steps = [...form.querySelectorAll('.step')];
  const bars = [...form.querySelectorAll('.bars li')];
  const label = document.getElementById('progress-label');
  const back = form.querySelector('[data-back]');
  const next = form.querySelector('[data-next]');
  const submit = form.querySelector('[data-submit]');
  const status = form.querySelector('.form-status');
  let current = 0;

  const val = (name) => (form.elements[name]?.value || '').trim();
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Each rule returns [field id, message] when the answer is not OK.
  const rules = [
    () => (val('business_name') ? [] : [['business_name', 'Enter your business name.']]),
    () => (need() ? [] : [['need', 'Choose what you need.']]),
    () => {
      const trade = form.querySelector('input[name="trade"]:checked');
      if (!trade) return [['trade', 'Choose your trade, or pick Other and type it.']];
      if (trade.value === 'Other' && !val('trade_other')) return [['trade_other', 'Type your trade.']];
      return [];
    },
    () => [], // "What do you want more of?" is optional: any answer, or none, is fine.
    () => {
      const link = val('current_link');
      if (!link && needsLink()) return [['current_link', 'Enter the link to your site, so we can look at it.']];
      return link && !/\S+\.\S+/.test(link) ? [['current_link', 'Enter a full link, like yourbusiness.ca, or leave it blank.']] : [];
    },
    () => {
      const errs = [];
      if (!EMAIL.test(val('email'))) errs.push(['email', 'Enter an email like name@yourbusiness.ca.']);
      const digits = val('phone').replace(/\D/g, '');
      if (digits && (digits.length < 10 || digits.length > 11)) errs.push(['phone', 'Enter a 10-digit phone number, or leave it blank.']);
      return errs;
    },
  ];

  const isGroup = (id) => id === 'trade' || id === 'need';
  const fieldFor = (id) => (isGroup(id) ? form.querySelector(`[data-group="${id}"]`) : document.getElementById(id));

  function showErrors(stepIndex, errs, moveFocus = true) {
    steps[stepIndex].querySelectorAll('.error').forEach((p) => { p.hidden = true; p.textContent = ''; });
    steps[stepIndex].querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    steps[stepIndex].querySelector('.chips')?.removeAttribute('data-invalid');
    for (const [id, msg] of errs) {
      const p = document.getElementById(`err-${id}`);
      p.textContent = msg;
      p.hidden = false;
      if (isGroup(id)) fieldFor(id).setAttribute('data-invalid', '');
      else fieldFor(id).setAttribute('aria-invalid', 'true');
    }
    if (errs.length && moveFocus) {
      const first = errs[0][0];
      (isGroup(first) ? fieldFor(first).querySelector('input') : fieldFor(first)).focus();
    }
    return errs.length === 0;
  }

  const check = (i) => showErrors(i, rules[i]());

  function go(i) {
    steps[current].removeAttribute('data-active');
    current = i;
    steps[current].setAttribute('data-active', '');
    label.textContent = `Step ${current + 1} of ${steps.length}`;
    bars.forEach((b, n) => (b.dataset.state = n < current ? 'done' : n === current ? 'current' : ''));
    back.hidden = current === 0;
    next.hidden = current === steps.length - 1;
    submit.textContent = sendLabel();
    form.querySelector('[data-link-opt]').hidden = needsLink();
    submit.toggleAttribute('data-show', current === steps.length - 1);
    steps[current].querySelector('h2').focus();
  }

  next.addEventListener('click', () => { if (check(current)) go(current + 1); });
  back.addEventListener('click', () => go(current - 1));

  // Skip leaves the optional question unanswered, so any ticks are cleared.
  form.querySelector('[data-skip]')?.addEventListener('click', (e) => {
    e.target.closest('.step').querySelectorAll('input[name="goal"]').forEach((c) => (c.checked = false));
    go(current + 1);
  });

  // Enter in a text field moves to the next step instead of submitting early.
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input[type="text"], input[type="email"], input[type="tel"]') && current < steps.length - 1) {
      e.preventDefault();
      next.click();
    }
  });

  // Once a field shows an error, re-check it as the person types or picks, so the message clears
  // before they reach Next. (Re-checking on blur moved the button mid-click and the click was lost.)
  form.addEventListener('input', () => {
    const shown = [...steps[current].querySelectorAll('.error:not([hidden])')].map((p) => p.id.slice(4));
    if (shown.length) showErrors(current, rules[current]().filter(([id]) => shown.includes(id)), false);
  });

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    for (let i = 0; i < steps.length; i++) {
      if (!rules[i]().length) continue;
      if (i !== current) go(i);
      check(i);
      return;
    }
    sending = true;
    submit.setAttribute('aria-disabled', 'true');
    submit.textContent = 'Sending…';
    status.removeAttribute('data-kind');
    status.textContent = 'Sending your request.';
    try {
      // The goal chips are several checkboxes; send them as one readable field in the email.
      const body = new FormData(form);
      const goals = body.getAll('goal');
      body.delete('goal');
      body.set('wants_more_of', goals.length ? goals.join(', ') : 'Not answered');
      body.set('follow_up_emails', form.elements.follow_up_emails.checked ? 'Yes' : 'No');
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || `HTTP ${res.status}`);
      // "Your plan" on /thanks: trade and wants-more-of stay in this tab only; nothing new is sent.
      try {
        const trade = body.get('trade') === 'Other' ? val('trade_other') : body.get('trade');
        sessionStorage.setItem('od-plan', JSON.stringify({ trade, goals, need: need() }));
      } catch { /* storage blocked: /thanks shows the plain message */ }
      window.location.href = '/team-review/thanks/';
    } catch {
      status.dataset.kind = 'error';
      status.textContent = `Your request did not send. Check your internet connection and press "${sendLabel()}" again.`;
      sending = false;
      submit.removeAttribute('aria-disabled');
      submit.textContent = sendLabel();
    }
  });
});
