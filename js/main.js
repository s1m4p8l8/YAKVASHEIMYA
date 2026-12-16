/* CodeWave Studio — сторінка замовлення */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => ctx.querySelectorAll(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Шапка: фон після прокручування ---------- */
  const header = $('#site-header');
  if (header && 'IntersectionObserver' in window) {
    // Сторожовий елемент замість scroll-обробника — без роботи на кожен кадр.
    const sentinel = document.createElement('div');
    sentinel.style.cssText = 'position:absolute;top:0;height:8px;width:1px;pointer-events:none';
    document.body.prepend(sentinel);
    new IntersectionObserver(([e]) => header.classList.toggle('is-scrolled', !e.isIntersecting))
      .observe(sentinel);
  }

  /* ---------- Мобільне меню ---------- */
  const menuBtn = $('.menu-btn');
  const siteNav = $('#site-nav');
  if (menuBtn && siteNav) {
    const setMenu = open => {
      siteNav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    };
    menuBtn.addEventListener('click', () => setMenu(!siteNav.classList.contains('is-open')));
    siteNav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && siteNav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener('click', e => {
      if (siteNav.classList.contains('is-open') && !e.target.closest('#site-nav, .menu-btn')) setMenu(false);
    });
  }

  /* ---------- Активний пункт меню ---------- */
  const navLinks = [...$$('[data-spy] a[href^="#"]')];
  const sections = [...new Set(navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean))];
  if (sections.length && 'IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navLinks.forEach(a => {
          const active = a.getAttribute('href') === id;
          a.classList.toggle('is-active', active);
          if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => navObserver.observe(s));
  }

  /* ---------- Вибір пакета з тарифу ---------- */
  const packageSelect = $('#package');
  const orderSection = $('#order');
  $$('[data-package]').forEach(btn => {
    btn.addEventListener('click', () => {
      packageSelect.value = btn.dataset.package;
      validateField(packageSelect);
      orderSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      packageSelect.focus({ preventScroll: true });
    });
  });

  /* ---------- Валідація форми ---------- */
  const form = $('#order-form');
  const status = $('#form-status');

  const messages = {
    name: { valueMissing: 'Вкажіть, будь ласка, ваше ім’я.', tooShort: 'Ім’я має містити щонайменше 2 символи.' },
    email: { valueMissing: 'Вкажіть email для зв’язку.', typeMismatch: 'Схоже, email введено некоректно.' },
    type: { valueMissing: 'Оберіть тип проєкту.' },
    package: { valueMissing: 'Оберіть пакет або консультацію.' }
  };

  function errorText(field) {
    const v = field.validity;
    if (v.valid) return '';
    const m = messages[field.name] || {};
    for (const key of ['valueMissing', 'typeMismatch', 'tooShort']) {
      if (v[key]) return m[key] || field.validationMessage;
    }
    return field.validationMessage;
  }

  function validateField(field) {
    if (!field.willValidate) return true;
    const wrapper = field.closest('.field');
    const errorEl = document.getElementById(field.id + '-err');
    const text = errorText(field);
    wrapper?.classList.toggle('has-error', !!text);
    field.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (errorEl) errorEl.textContent = text;
    return !text;
  }

  if (form) {
    // Перевіряємо поле після того, як користувач з нього вийшов, і далі — під час введення.
    form.addEventListener('focusout', e => {
      if (e.target.matches('[required]')) { e.target.dataset.touched = '1'; validateField(e.target); }
    });
    form.addEventListener('input', e => { if (e.target.dataset.touched) validateField(e.target); });
    form.addEventListener('change', e => { if (e.target.matches('select[required]')) validateField(e.target); });

    form.addEventListener('submit', e => {
      e.preventDefault();
      status.textContent = '';
      status.classList.remove('is-success');

      const fields = [...form.querySelectorAll('[required]')];
      let firstInvalid = null;
      fields.forEach(f => {
        f.dataset.touched = '1';
        if (!validateField(f) && !firstInvalid) firstInvalid = f;
      });

      if (firstInvalid) { firstInvalid.focus(); return; }

      status.classList.add('is-success');
      status.textContent = '✓ Тест пройдено. Дані перевірені у браузері, але не надіслані.';
    });
  }

  /* ---------- Калькулятор маржинальності ---------- */
  const sale = $('#sale');
  const cost = $('#cost');
  const gainEl = $('#gain');
  const marginEl = $('#margin');
  const markupEl = $('#markup');
  const meter = $('#meter');
  const nf = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 }); // створюємо один раз

  function calc() {
    const p = sale.valueAsNumber;
    const c = cost.valueAsNumber;
    if (!(p > 0) || !(c >= 0) || !Number.isFinite(p + c)) {
      gainEl.textContent = 'Перевірте значення';
      gainEl.classList.add('is-invalid');
      marginEl.textContent = markupEl.textContent = '—';
      meter.style.width = '0';
      return;
    }
    const g = p - c;
    const margin = (g / p) * 100;
    gainEl.classList.remove('is-invalid');
    gainEl.textContent = nf.format(g) + ' грн';
    marginEl.textContent = nf.format(margin) + '%';
    markupEl.textContent = c > 0 ? nf.format((g / c) * 100) + '%' : '—';
    meter.style.width = Math.max(0, Math.min(100, margin)) + '%';
  }

  if (sale && cost) {
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(calc); };
    sale.addEventListener('input', schedule);
    cost.addEventListener('input', schedule);
    calc();
  }

  /* ---------- Поява блоків під час прокручування ---------- */
  const revealItems = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(el => el.classList.add('is-visible'));
  } else {
    // Невелика затримка для сусідніх карток у межах одного рядка.
    revealItems.forEach(el => {
      const i = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
    });
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach(el => revealObserver.observe(el));
  }
})();
