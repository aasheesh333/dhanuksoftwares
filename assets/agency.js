/* ==========================================================================
   Dhanuk Softwares — Luxury Editorial Runtime v5.0 (Zero Dependencies)
   - Zero-Crop Cinematic Hero Showcase Switcher ([data-cinema])
   - Ambient Velvet Cursor Spotlight on Dark Sheets ([data-spotlight])
   - Subtle Cuberto Magnetic Pill Hover ([data-magnetic], fine pointer only)
   - Mobile Drawer Navigation across ALL pages
   - Interactive Instant Scope & Price Estimator (USD / INR)
   - Native <dialog> Quick Quote Modal + Safari closedby="any" fallback
   - Accessible Form Validation (:user-invalid + WeakMap + live region)
   - Portfolio & Blog Search/Category Filters
   ========================================================================== */

(() => {
  'use strict';

  const WA_NUMBER = '919582918661';
  const SALES_EMAIL = 'sales@dhanuksoftwares.com';

  // ── Auto footer year ───────────────────────────────────────────────────
  document.querySelectorAll('[data-year], #footer-year').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  // ── Mobile navigation drawer ───────────────────────────────────────────
  const navToggle = document.getElementById('nav-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileDrawer.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ── Cinematic Hero Zero-Crop Showcase Switcher ([data-cinema]) ─────────
  const cinema = document.querySelector('[data-cinema]');
  if (cinema) {
    const tabs = Array.from(cinema.querySelectorAll('[data-cinema-tab]'));
    const slides = Array.from(cinema.querySelectorAll('[data-cinema-slide]'));
    function activateSlide(key) {
      tabs.forEach((t) => t.setAttribute('aria-selected', t.dataset.cinemaTab === key ? 'true' : 'false'));
      slides.forEach((s) => { s.hidden = s.dataset.cinemaSlide !== key; });
    }
    tabs.forEach((t) => {
      t.addEventListener('click', () => activateSlide(t.dataset.cinemaTab));
    });
  }

  // ── Desktop-Only Fine Pointer Micro-Interactions (Spotlight + Magnetic) ─
  const canHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  if (canHoverFine) {
    // Velvet ambient cursor spotlight on dark Obsidian Plum sheets
    document.querySelectorAll('[data-spotlight]').forEach((sheet) => {
      let rafId = 0;
      let nextX = '50%';
      let nextY = '25%';
      sheet.addEventListener('pointermove', (e) => {
        const r = sheet.getBoundingClientRect();
        nextX = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`;
        nextY = `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
        if (!rafId) {
          rafId = requestAnimationFrame(() => {
            sheet.style.setProperty('--mx', nextX);
            sheet.style.setProperty('--my', nextY);
            rafId = 0;
          });
        }
      });
    });

    // Subtle tactile magnetic pull (capped ±4.5px, clean reset on leave/blur)
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4.5;
        const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 3.5;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      const reset = () => { el.style.transform = ''; };
      el.addEventListener('pointerleave', reset);
      el.addEventListener('blur', reset);
    });
  }

  // ── Accessible Marquee Pause/Play Toggle (WCAG 2.2.2) ──────────────────
  document.querySelectorAll('[data-marquee-toggle]').forEach((btn) => {
    const targetId = btn.getAttribute('aria-controls');
    const track = targetId ? document.getElementById(targetId) : null;
    if (!track) return;
    btn.addEventListener('click', () => {
      const paused = track.classList.toggle('is-paused');
      btn.textContent = paused ? 'Play' : 'Pause';
    });
  });

  // ── Interactive Instant Scope & Price Estimator ────────────────────────
  const estimator = document.querySelector('[data-estimator]');
  if (estimator) {
    const MATRIX = {
      web: {
        label: 'Website / Web App',
        starter: { usd: '$800 – $1,800', inr: '₹25,000 – ₹55,000', time: '5–10 days launch' },
        growth:  { usd: '$2,000 – $4,800', inr: '₹65,000 – ₹1,60,000', time: '2–3 weeks launch' },
        scale:   { usd: '$5,500 – $14,000+', inr: '₹1,80,000 – ₹4,50,000+', time: '4–8 weeks launch' }
      },
      ecom: {
        label: 'E-Commerce Storefront',
        starter: { usd: '$1,200 – $2,400', inr: '₹35,000 – ₹75,000', time: '7–14 days launch' },
        growth:  { usd: '$2,500 – $6,000', inr: '₹80,000 – ₹2,00,000', time: '2–4 weeks launch' },
        scale:   { usd: '$6,500 – $16,000+', inr: '₹2,20,000 – ₹5,50,000+', time: '4–8 weeks launch' }
      },
      app: {
        label: 'Mobile App (Android / iOS)',
        starter: { usd: '$2,500 – $5,500', inr: '₹85,000 – ₹1,80,000', time: '3–5 weeks launch' },
        growth:  { usd: '$6,000 – $14,000', inr: '₹2,00,000 – ₹4,50,000', time: '5–9 weeks launch' },
        scale:   { usd: '$15,000 – $35,000+', inr: '₹5,00,000 – ₹12,00,000+', time: '8–14 weeks launch' }
      },
      both: {
        label: 'App + Website Ecosystem',
        starter: { usd: '$3,500 – $7,500', inr: '₹1,20,000 – ₹2,50,000', time: '4–7 weeks launch' },
        growth:  { usd: '$8,000 – $18,000', inr: '₹2,80,000 – ₹6,00,000', time: '6–10 weeks launch' },
        scale:   { usd: '$20,000 – $45,000+', inr: '₹6,50,000 – ₹15,00,000+', time: '10–16 weeks launch' }
      }
    };

    const state = { type: 'web', tier: 'growth', currency: 'USD' };
    const priceEl = estimator.querySelector('[data-est-price]');
    const timeEl = estimator.querySelector('[data-est-time]');
    const summaryEl = estimator.querySelector('[data-est-summary]');
    const waBtn = estimator.querySelector('[data-est-wa]');
    const mailBtn = estimator.querySelector('[data-est-mail]');

    function renderEstimator() {
      const cfg = MATRIX[state.type][state.tier];
      const label = MATRIX[state.type].label;
      const tierName = state.tier === 'starter' ? 'Fast Launch MVP' : state.tier === 'growth' ? 'Business Flagship' : 'Custom Scale';
      const priceText = state.currency === 'INR' ? cfg.inr : cfg.usd;
      if (priceEl) priceEl.textContent = priceText;
      if (timeEl) timeEl.textContent = `Estimated timeline: ${cfg.time} · Fixed price`;
      if (summaryEl) summaryEl.textContent = `${label} · ${tierName}`;
      const msg = `Hi Dhanuk Softwares,\n\nI used your website estimator:\n• Project: ${label}\n• Tier: ${tierName}\n• Estimated Budget: ${priceText}\n• Target Timeline: ${cfg.time}\n\nCan we discuss a fixed quote?`;
      if (waBtn) waBtn.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
      if (mailBtn) mailBtn.href = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(`Quote Request — ${label} (${tierName})`)}&body=${encodeURIComponent(msg)}`;
    }

    estimator.querySelectorAll('button[data-est-type]').forEach((b) => {
      b.addEventListener('click', () => {
        state.type = b.dataset.estType;
        estimator.querySelectorAll('button[data-est-type]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        renderEstimator();
      });
    });

    estimator.querySelectorAll('button[data-est-tier]').forEach((b) => {
      b.addEventListener('click', () => {
        state.tier = b.dataset.estTier;
        estimator.querySelectorAll('button[data-est-tier]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        renderEstimator();
      });
    });

    estimator.querySelectorAll('button[data-est-currency]').forEach((b) => {
      b.addEventListener('click', () => {
        state.currency = b.dataset.estCurrency;
        estimator.querySelectorAll('button[data-est-currency]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        renderEstimator();
      });
    });

    renderEstimator();
  }

  // ── Native <dialog> Quick Quote Modal + Safari closedby="any" fallback ─
  const quoteDialog = document.getElementById('quick-quote-dialog');
  if (quoteDialog) {
    document.querySelectorAll('[data-open-quote]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const presetService = trigger.dataset.service;
        if (presetService) {
          const match = quoteDialog.querySelector(`input[name="service"][value="${CSS.escape(presetService)}"]`);
          if (match) match.checked = true;
        }
        quoteDialog.showModal();
      });
    });

    quoteDialog.querySelectorAll('[data-close-quote]').forEach((btn) => {
      btn.addEventListener('click', () => quoteDialog.close('dismiss'));
    });

    quoteDialog.addEventListener('close', () => {
      quoteDialog.returnValue = '';
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      quoteDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, quoteDialog); });
      quoteDialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, quoteDialog)) quoteDialog.close('backdrop'); });
    }
  }

  // ── Budget tiers per currency (Global USD + India INR) ─────────────────
  const BUDGET_TIERS = {
    USD: [
      { value: '', label: 'Not sure yet — advise me' },
      { value: '$800 – $2,000', label: '$800 – $2,000 (Landing / Business Site)' },
      { value: '$2,000 – $5,500', label: '$2,000 – $5,500 (E-Commerce / Custom Web)' },
      { value: '$5,500 – $15,000', label: '$5,500 – $15,000 (Mobile App / Web Platform)' },
      { value: '$15,000 – $35,000', label: '$15,000 – $35,000 (Full App + Web Ecosystem)' },
      { value: '$35,000+', label: '$35,000+ (Enterprise / Dedicated Squad)' }
    ],
    INR: [
      { value: '', label: 'Not sure yet — advise me' },
      { value: '₹25,000 – ₹60,000', label: '₹25,000 – ₹60,000 (Business Site / Landing)' },
      { value: '₹60,000 – ₹1,60,000', label: '₹60,000 – ₹1,60,000 (E-Commerce / Custom Web)' },
      { value: '₹1,60,000 – ₹4,00,000', label: '₹1,60,000 – ₹4,00,000 (Mobile App / SaaS MVP)' },
      { value: '₹4,00,000 – ₹9,00,000', label: '₹4,00,000 – ₹9,00,000 (Full App + Web Product)' },
      { value: '₹9,00,000+', label: '₹9,00,000+ (Enterprise / Dedicated Team)' }
    ]
  };

  function bindCurrencySwitcher(form) {
    const scope = form.closest('.quote-card, .modal-body') || form;
    const buttons = scope.querySelectorAll('button[data-currency]');
    const select = form.querySelector('select[name="budget"]');
    if (!buttons.length || !select) return;

    function applyCurrency(code) {
      const tiers = BUDGET_TIERS[code] || BUDGET_TIERS.USD;
      select.innerHTML = '';
      tiers.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.value;
        opt.textContent = t.label;
        select.appendChild(opt);
      });
      buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.currency === code ? 'true' : 'false'));
      form.dataset.currency = code;
    }

    buttons.forEach((btn) => btn.addEventListener('click', () => applyCurrency(btn.dataset.currency)));
    applyCurrency(form.dataset.currency || 'USD');
  }

  // ── Centralized polite live region for form error announcements ────────
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announceError = (el) => {
    const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => { announcer.textContent = label + spokenText(error); }, 450);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const validateFieldCustom = (el) => {
    if (el.name === 'phone' && el.value.trim()) {
      const digits = el.value.replace(/\D/g, '');
      if (digits.length < 7) {
        el.setCustomValidity('Enter at least 7 digits including country code.');
        return;
      }
    }
    if (el.name === 'email' && el.value.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim())) {
        el.setCustomValidity('Enter an email address in the format name@company.com.');
        return;
      }
    }
    el.setCustomValidity('');
  };

  const syncAria = (el, announce = false, forceCheck = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    validateFieldCustom(el);
    let invalid;
    if (supportsUserInvalid) {
      invalid = forceCheck
        ? !el.validity.valid
        : (el.matches(':user-invalid') || (el.classList.contains('user-invalid-fallback') && !el.validity.valid));
      if (forceCheck && invalid) el.classList.add('user-invalid-fallback');
      else if (el.validity.valid) el.classList.remove('user-invalid-fallback');
    } else {
      const state = dirtyState.get(el);
      invalid = (forceCheck || (state && state.hasBlurred && state.hasInteracted)) && !el.validity.valid;
      el.classList.toggle('user-invalid-fallback', invalid);
      el.classList.toggle('user-valid-fallback', !invalid && Boolean(state && state.hasInteracted && el.value.trim()));
    }

    if (invalid) {
      if (announce && !announced.has(el)) { announceError(el); announced.add(el); }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) { clearTimeout(announceTimer); announcer.textContent = ''; }
    }
  };

  function initQuoteForm(form) {
    bindCurrencySwitcher(form);
    const fields = form.querySelectorAll('input, select, textarea');
    fields.forEach((el) => {
      if (el.type === 'radio' || el.type === 'checkbox') return;
      el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener('blur', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(el, state);
      syncAria(el, true);
    }, true);

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      validateFieldCustom(el);
      if (el.getAttribute('aria-invalid') === 'true' || state.hasBlurred) syncAria(el, false);
    });

    form.addEventListener('invalid', (e) => {
      announced.add(e.target);
      syncAria(e.target, false, true);
    }, true);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstInvalid = null;
      fields.forEach((el) => {
        if (el.type === 'radio' || el.type === 'checkbox') return;
        validateFieldCustom(el);
        const ok = el.validity.valid;
        syncAria(el, false, true);
        if (!ok && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const data = new FormData(form);
      const service = String(data.get('service') || 'Website / App').trim();
      const name = String(data.get('name') || '').trim();
      const phone = String(data.get('phone') || '').trim();
      const email = String(data.get('email') || '').trim();
      const company = String(data.get('company') || '').trim();
      const budget = String(data.get('budget') || '').trim();
      const timeline = String(data.get('timeline') || '').trim();
      const details = String(data.get('details') || '').trim();

      const lines = [
        'New Project Quote Request — Dhanuk Softwares',
        '',
        `Service: ${service}`,
        `Name: ${name}`,
        `WhatsApp / Phone: ${phone}`
      ];
      if (email) lines.push(`Email: ${email}`);
      if (company) lines.push(`Company / Country: ${company}`);
      if (budget) lines.push(`Budget: ${budget}`);
      if (timeline) lines.push(`Timeline: ${timeline}`);
      lines.push('', 'Project Brief:', details);

      const message = lines.join('\n');
      const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
      const subject = `Project Quote — ${service} — ${name}`;
      const mailHref = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      const channel = e.submitter?.dataset?.channel || 'whatsapp';

      if (channel === 'whatsapp') window.open(waHref, '_blank', 'noopener');
      else if (channel === 'email') window.location.href = mailHref;

      const statusBox = form.querySelector('[data-quote-status]');
      if (statusBox) {
        const waFallback = statusBox.querySelector('[data-fallback-wa]');
        const mailFallback = statusBox.querySelector('[data-fallback-mail]');
        const copyBtn = statusBox.querySelector('[data-fallback-copy]');
        const summary = statusBox.querySelector('[data-status-text]');
        if (waFallback) waFallback.href = waHref;
        if (mailFallback) mailFallback.href = mailHref;
        if (summary) {
          summary.textContent = channel === 'whatsapp'
            ? 'WhatsApp opened with your brief ready to send to +91 95829 18661. Email & copy fallbacks are ready below.'
            : `Email draft to ${SALES_EMAIL} opened. Prefer instant chat? Open WhatsApp below.`;
        }
        if (copyBtn) {
          copyBtn.onclick = () => {
            if (navigator.clipboard) {
              navigator.clipboard.writeText(message).then(() => {
                copyBtn.textContent = 'Copied brief ✓';
                setTimeout(() => { copyBtn.textContent = 'Copy brief'; }, 2400);
              }).catch(() => {});
            }
          };
        }
        statusBox.classList.add('is-visible');
        statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  document.querySelectorAll('form[data-quote-form]').forEach(initQuoteForm);

  // ── Portfolio Filters (All / Websites / Figma UI / Apps) ───────────────
  const filterRoot = document.querySelector('[data-portfolio-filter]');
  if (filterRoot) {
    const pills = Array.from(filterRoot.querySelectorAll('[data-filter]'));
    const sitesSection = document.getElementById('websites-section');
    const uiSection = document.getElementById('uiux-section');
    const appsSection = document.getElementById('apps-section');
    const note = document.getElementById('pf-result-note');
    const siteCards = Array.from(document.querySelectorAll('[data-pf-item="website"]'));
    const uiCards = Array.from(document.querySelectorAll('[data-pf-item="uiux"]'));
    const appRows = Array.from(document.querySelectorAll('[data-pf-item="app"]'));

    const setCount = (k, n) => { const el = filterRoot.querySelector(`[data-count="${k}"]`); if (el) el.textContent = String(n); };
    setCount('all', siteCards.length + uiCards.length + appRows.length);
    setCount('website', siteCards.length);
    setCount('uiux', uiCards.length);
    setCount('app', appRows.length);

    function applyFilter(mode, pushHash) {
      const showSites = mode === 'all' || mode === 'website';
      const showUi = mode === 'all' || mode === 'uiux';
      const showApps = mode === 'all' || mode === 'app';
      if (sitesSection) sitesSection.hidden = !showSites;
      if (uiSection) uiSection.hidden = !showUi;
      if (appsSection) appsSection.hidden = !showApps;
      siteCards.forEach((el) => { el.hidden = !showSites; });
      uiCards.forEach((el) => { el.hidden = !showUi; });
      appRows.forEach((el) => { el.hidden = !showApps; });
      pills.forEach((p) => p.setAttribute('aria-selected', p.dataset.filter === mode ? 'true' : 'false'));
      const shown = (showSites ? siteCards.length : 0) + (showUi ? uiCards.length : 0) + (showApps ? appRows.length : 0);
      if (note) {
        const labels = { all: 'selected websites, UI systems & apps', website: 'websites & digital storefronts', uiux: 'Figma mobile & product UI/UX systems', app: 'mobile apps & web tools' };
        note.textContent = `Showing ${shown} ${labels[mode] || labels.all}`;
      }
      if (pushHash) {
        const nextUrl = mode === 'all' ? window.location.pathname : `${window.location.pathname}#${mode}`;
        history.replaceState({}, '', nextUrl);
      }
    }

    pills.forEach((p) => p.addEventListener('click', () => applyFilter(p.dataset.filter, true)));
    const hash = (window.location.hash || '').replace('#', '');
    applyFilter(['website', 'uiux', 'app'].includes(hash) ? hash : 'all', false);
  }

  // ── Blog index search + category filter ────────────────────────────────
  const blogFilter = document.querySelector('[data-blog-filter]');
  if (blogFilter) {
    const searchInput = document.getElementById('blog-search');
    const pills = Array.from(blogFilter.querySelectorAll('[data-blog-cat]'));
    const cards = Array.from(document.querySelectorAll('[data-blog-card]'));
    const countNote = document.getElementById('blog-result-count');
    let activeCat = 'all';

    function runBlogFilter() {
      const q = (searchInput?.value || '').toLowerCase().trim();
      let visible = 0;
      cards.forEach((card) => {
        const cat = (card.dataset.category || '').toLowerCase();
        const text = (card.dataset.search || '').toLowerCase();
        const okCat = activeCat === 'all' || cat === activeCat;
        const okQ = !q || text.includes(q);
        card.hidden = !(okCat && okQ);
        if (okCat && okQ) visible++;
      });
      if (countNote) countNote.textContent = `${visible} article${visible === 1 ? '' : 's'} shown`;
    }

    pills.forEach((p) => {
      p.addEventListener('click', () => {
        activeCat = p.dataset.blogCat || 'all';
        pills.forEach((x) => x.setAttribute('aria-selected', x === p ? 'true' : 'false'));
        runBlogFilter();
      });
    });

    if (searchInput) {
      let t;
      searchInput.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(runBlogFilter, 80);
      });
    }
    runBlogFilter();
  }
})();
