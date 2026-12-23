/* ==========================================================================
   main.js — interaction layer for the editorial portfolio
   Smooth scroll (Lenis), reveals, count-ups, active section + scroll ruler,
   Dhaka clock, theme switch, phone menu, project hover preview, copy
   buttons, contact form (opens the visitor's email app) and a toast.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EMAIL = 'alexanthonio05@gmail.com';

  /* -------------------------------------------------------- Smooth scroll */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
  function goTo(hash) {
    var el = hash === '#top' ? document.body : document.getElementById(hash.slice(1));
    if (!el) return false;
    if (lenis) lenis.scrollTo(hash === '#top' ? 0 : el, { offset: hash === '#top' ? 0 : -(parseInt(getComputedStyle(doc).getPropertyValue('--nav-h'), 10) || 72) - 8, duration: 1.3 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (hash.length < 2) return;
    closeSheet();
    if (goTo(hash)) { e.preventDefault(); history.replaceState(null, '', hash === '#top' ? location.pathname : hash); }
  });

  /* ---------------------------------------------------------------- Toast */
  var toastEl = $('#toast'), toastText = $('#toastText'), toastT = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastText.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  /* ---------------------------------------------------------------- Theme */
  var themeBtn = $('#themeToggle');
  function applyTheme(t, save) {
    doc.setAttribute('data-theme', t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0f0f0e' : '#f3f2ee');
    if (themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (save) { try { localStorage.setItem('theme', t); } catch (e) {} }
  }
  applyTheme(doc.getAttribute('data-theme') || 'light', false);
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !reduce) document.startViewTransition(function () { applyTheme(next, true); });
    else applyTheme(next, true);
  });
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var follow = function (e) { var saved = null; try { saved = localStorage.getItem('theme'); } catch (x) {} if (!saved) applyTheme(e.matches ? 'dark' : 'light', false); };
    if (mq.addEventListener) mq.addEventListener('change', follow);
  }

  /* ----------------------------------------------------------- Phone menu */
  var menuBtn = $('#menuBtn'), sheet = $('#sheet');
  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('span').textContent = 'Menu';
    if (lenis) lenis.start();
    doc.style.overflow = '';
  }
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', function () {
      if (!sheet.hidden) { closeSheet(); return; }
      sheet.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.querySelector('span').textContent = 'Close';
      if (lenis) lenis.stop();
      doc.style.overflow = 'hidden';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  }

  /* ---------------------------------------------------------------- Clock */
  var clock = $('#clock');
  function tickClock() {
    if (!clock) return;
    try {
      clock.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch (e) { clock.textContent = ''; }
  }
  tickClock(); setInterval(tickClock, 15000);

  /* ------------------------------------------------- Reveals + count-ups */
  function countUp(el) {
    var end = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (isNaN(end)) return;
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var k = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = (end * k).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  $$('.head__title').forEach(function (h) {
    var dot = h.querySelector('.dot-accent');
    if (dot) dot.remove();
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim() + (dot ? '.' : ''));
    h.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--wi:' + i + '"><span>' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>';
    }).join(' ');
    if (dot) h.lastElementChild.firstElementChild.appendChild(dot);
  });

  $$('[data-stagger]').forEach(function (g) {
    $$('[data-reveal]', g).forEach(function (el, i) { el.style.setProperty('--d', (i * 0.08) + 's'); });
  });
  var reveals = $$('[data-reveal], .case');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------ Active section, nav state, ruler */
  var nav = $('#nav');
  var navLinks = $$('.nav__links a');
  var sections = $$('main section[id]');
  var knob = $('#rulerKnob'), knobLabel = $('#rulerLabel');
  var lastLabel = '', lastY = window.scrollY || 0;
  var portraitImg = $('.hero__portrait img');
  var cases = $$('.case');
  var caseImgs = $$('.case__media img');
  var road = $('#road'), roadFill = $('#roadFill'), stops = $$('.stop');
  var vh = window.innerHeight;
  function onScroll() {
    var y = window.scrollY || doc.scrollTop;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 12);
      var sheetOpen = sheet && !sheet.hidden;
      if (!sheetOpen && y > 480 && y > lastY + 4) nav.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 480) nav.classList.remove('is-hidden');
    }
    velocity = y - lastY;
    lastY = y;

    if (!reduce) {
      if (portraitImg && y < vh * 1.2) portraitImg.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
      caseImgs.forEach(function (img) {
        var r = img.parentNode.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var k = ((r.top + r.height / 2) - vh / 2) / vh;
        img.style.setProperty('--py', (k * -40).toFixed(1) + 'px');
      });
      // A card eases back as the next one slides over it
      if (window.innerWidth > 760) cases.forEach(function (c, i) {
        var next = cases[i + 1], card = c.firstElementChild;
        if (!next) return;
        var top = c.getBoundingClientRect().top, nTop = next.getBoundingClientRect().top;
        var span = Math.max(1, c.offsetHeight);
        var p = Math.min(1, Math.max(0, 1 - (nTop - top) / span));
        card.style.setProperty('--s', (1 - p * 0.045).toFixed(4));
        card.style.setProperty('--b', (1 - p * 0.06).toFixed(4));
      });
    }

    if (road && roadFill) {
      var rr = road.getBoundingClientRect();
      var p2 = Math.min(1, Math.max(0, (vh * 0.6 - rr.top) / rr.height));
      roadFill.parentNode.style.setProperty('--p', p2.toFixed(4));
      stops.forEach(function (st) { st.classList.toggle('is-past', st.getBoundingClientRect().top < vh * 0.6); });
    }

    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    if (knob) knob.style.top = (Math.min(1, y / max) * 100).toFixed(2) + '%';

    var mid = window.innerHeight * 0.4, current = null;
    sections.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) current = s; });
    var id = current ? current.id : 'top';
    navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); });
    var label = current && current.getAttribute('data-label') ? current.getAttribute('data-label') : 'Intro';
    if (knobLabel && label !== lastLabel) { knobLabel.textContent = label; lastLabel = label; }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; onScroll(); });
  onScroll();

  /* --------------------------------------------------------------- Ticker */
  // Drifts on its own and leans into the direction you scroll, then settles.
  var velocity = 0;
  var track = $('#tickerTrack');
  if (track) {
    var set = track.firstElementChild;
    for (var c = 0; c < 2; c++) track.appendChild(set.cloneNode(true));
    var off = 0, boost = 0, setW = set.offsetWidth, lastT = performance.now();
    window.addEventListener('resize', function () { setW = set.offsetWidth; });
    (function tick(now) {
      var dt = Math.min(64, now - lastT); lastT = now;
      var base = reduce ? 28 : 42; // px per second
      if (!reduce) boost += (Math.max(-30, Math.min(30, velocity)) * 6 - boost) * 0.06;
      velocity *= 0.9;
      off -= (base + boost) * dt / 1000;
      if (setW) { off %= setW; if (off > 0) off -= setW; }
      track.style.transform = 'translate3d(' + off.toFixed(2) + 'px,0,0)';
      requestAnimationFrame(tick);
    })(lastT);
  }

  /* --------------------------------------------- Project hover preview */
  var list = $('#indexList'), peek = $('#indexPeek');
  if (list && peek && finePointer && !reduce) {
    var img = peek.querySelector('img');
    var x = 0, y = 0, px = 0, py = 0, running = false, active = false;
    $$('a[data-img]', list).forEach(function (a) { var pre = new Image(); pre.src = a.getAttribute('data-img'); });
    function loop() {
      px += (x - px) * 0.18; py += (y - py) * 0.18;
      var rot = Math.max(-8, Math.min(8, (x - px) * 0.08));
      peek.style.transform = 'translate3d(' + (px + 24) + 'px,' + (py - 100) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + (active ? 1 : 0.85) + ')';
      if (active || Math.abs(x - px) > 0.5) requestAnimationFrame(loop); else running = false;
    }
    list.addEventListener('pointermove', function (e) {
      x = e.clientX; y = e.clientY;
      if (!running) { running = true; if (!active) { px = x; py = y; } requestAnimationFrame(loop); }
    });
    $$('a[data-img]', list).forEach(function (a) {
      a.addEventListener('pointerenter', function () { img.src = a.getAttribute('data-img'); active = true; peek.classList.add('is-on'); });
    });
    list.addEventListener('pointerleave', function () { active = false; peek.classList.remove('is-on'); });
  }

  /* ---------------------------------------------------------------- Copy */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  function copyButton(btn, attr, msg) {
    if (!btn) return;
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var value = btn.getAttribute(attr);
      var done = function () { toast(msg); btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = label; }, 2000); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, function () { fallbackCopy(value); done(); });
      else { fallbackCopy(value); done(); }
    });
  }
  copyButton($('#copyEmail'), 'data-email', 'Email copied');
  copyButton($('#copyCite'), 'data-cite', 'Citation copied');

  /* ---------------------------------------------------------------- Form */
  var form = $('#contactForm'), formDone = $('#formDone');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, email = form.elements.email, message = form.elements.message;
      var bad = null;
      [name, email, message].forEach(function (f) {
        var ok = f.value.trim() !== '' && (f.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) bad = f;
      });
      if (bad) { bad.focus(); toast(bad === email ? 'Please enter a valid email' : 'Please fill in every field'); return; }
      var subject = 'Portfolio enquiry from ' + name.value.trim();
      var body = message.value.trim() + '\n\n— ' + name.value.trim() + ' (' + email.value.trim() + ')';
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      if (formDone) formDone.hidden = false;
      toast('Opening your email app');
    });
    $$('input, textarea', form).forEach(function (f) {
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') f.setAttribute('aria-invalid', 'false'); });
    });
  }

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(Math.max(2026, new Date().getFullYear()));

  /* ------------------------------------------------------------- Ready */
  function ready() { requestAnimationFrame(function () { doc.classList.add('is-ready'); }); }
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })]).then(ready);
  } else ready();
})();
