/* Avishek Debnath, personal website. Small helpers, no libraries. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  /* ---------- Toast message ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2200);
  }

  /* ---------- Clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (err) { reject(err); }
      document.body.removeChild(area);
    });
  }

  $$('[data-copy], [data-copy-from]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var sourceId = btn.getAttribute('data-copy-from');
      if (sourceId) {
        var source = document.getElementById(sourceId);
        text = source ? source.textContent : '';
      }
      if (!text) return;
      copyText(text.trim()).then(function () {
        toast(btn.getAttribute('data-copied') || 'Copied');
      }, function () {
        toast('Copy did not work. Select the text and copy it by hand.');
      });
    });
  });

  /* ---------- Email links ---------- */
  /* In index.html each email link opens a new Gmail message in a new tab, which works on computers.
     Phone and tablet browsers open the Gmail inbox for that link instead of a new message, so there
     the link becomes mailto:, which opens the device's mail app with the address already filled in. */
  (function emailLinks() {
    var links = $$('a[data-email]');
    if (!links.length) return;
    var ua = navigator.userAgent || '';
    var phoneOrTablet = (navigator.userAgentData && navigator.userAgentData.mobile) ||
      /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!phoneOrTablet) return;
    links.forEach(function (link) {
      var address = link.getAttribute('data-email');
      if (!address) return;
      link.setAttribute('href', 'mailto:' + address);
      link.removeAttribute('target');
      link.removeAttribute('rel');
    });
  })();

  /* ---------- Light and dark theme ---------- */
  var themeBtn = $('#theme-toggle');
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var themeColors = { light: '#fbfbfc', dark: '#10141f' };

  function activeTheme() {
    var chosen = root.getAttribute('data-theme');
    if (chosen === 'dark' || chosen === 'light') return chosen;
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function syncTheme() {
    var current = activeTheme();
    var next = current === 'dark' ? 'light' : 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      themeBtn.setAttribute('title', 'Switch to ' + next + ' theme');
    }
    if (root.getAttribute('data-theme')) {
      $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', themeColors[current]); });
    }
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = activeTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (err) { /* storage may be blocked */ }
      syncTheme();
    });
  }
  if (darkQuery) {
    var onSystemChange = function () { syncTheme(); };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemChange);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemChange);
  }
  syncTheme();

  /* ---------- Header: mobile menu and border on scroll ---------- */
  var header = $('#site-header');
  var menuBtn = $('#menu-toggle');
  var nav = $('#site-nav');

  function setMenu(open) {
    if (!header || !menuBtn) return;
    header.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
  }
  if (nav) {
    $$('a', nav).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header && header.classList.contains('menu-open')) {
      setMenu(false);
      if (menuBtn) menuBtn.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (header && header.classList.contains('menu-open') && !header.contains(e.target)) setMenu(false);
  });

  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Highlight the section in view ---------- */
  var navLinks = nav ? $$('a[href^="#"]', nav) : [];

  if ('IntersectionObserver' in window && navLinks.length) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var current = null;
      navLinks.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        if (visible[id]) current = id;
      });
      navLinks.forEach(function (a) {
        var on = a.getAttribute('href').slice(1) === current;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var section = document.getElementById(a.getAttribute('href').slice(1));
      if (section) spy.observe(section);
    });
  }

  /* ---------- Moving text in the intro: typed letter by letter, then erased, then the next sentence ---------- */
  (function typedLine() {
    var box = $('[data-typed]');
    if (!box) return;
    var out = $('.typed-text', box);
    var phrases = $$('.typed-source > span', box)
      .map(function (s) { return s.textContent.replace(/\s+/g, ' ').trim(); })
      .filter(function (s) { return s.length > 0; });
    if (!out || !phrases.length) return;

    var TYPE = 75, JITTER = 45, ERASE = 32, HOLD = 1900, GAP = 450, START = 650;

    // An invisible copy of the line, used to measure each sentence
    var meter = document.createElement('span');
    var meterText = document.createElement('span');
    meter.className = 'typed-meter';
    meter.setAttribute('aria-hidden', 'true');
    meter.appendChild(meterText);
    box.appendChild(meter);

    var widths = [];
    function measure() {
      var tallest = 0;
      meter.style.whiteSpace = 'nowrap';
      widths = phrases.map(function (p) {
        meterText.textContent = p;
        return meterText.getBoundingClientRect().width;
      });
      meter.style.whiteSpace = 'normal';
      phrases.forEach(function (p) {
        meterText.textContent = p + '\u2003';
        tallest = Math.max(tallest, meter.getBoundingClientRect().height);
      });
      meterText.textContent = '';
      if (tallest > 0) box.style.minHeight = Math.ceil(tallest) + 'px';
    }
    function fitColors(index) {
      var w = Math.round(widths[index] || 0);
      if (w > 0) out.style.setProperty('--typed-w', w + 'px');
    }

    measure();

    if (reduceMotion) {
      out.textContent = phrases[0];
      fitColors(0);
      box.classList.add('is-static');
      return;
    }

    var index = 0, shown = 0, erasing = false, timer = null, running = false;
    var inView = true;

    function schedule(ms) {
      clearTimeout(timer);
      timer = setTimeout(step, ms);
    }

    function step() {
      timer = null;
      if (!running) return;
      var full = phrases[index];
      if (!erasing) {
        shown += 1;
        out.textContent = full.slice(0, shown);
        if (shown >= full.length) {
          erasing = true;
          box.classList.remove('is-typing');
          schedule(HOLD);
        } else {
          box.classList.add('is-typing');
          schedule(TYPE + Math.random() * JITTER);
        }
        return;
      }
      shown -= 1;
      out.textContent = full.slice(0, Math.max(shown, 0));
      if (shown <= 0) {
        shown = 0;
        erasing = false;
        index = (index + 1) % phrases.length;
        fitColors(index);
        box.classList.remove('is-typing');
        schedule(GAP);
      } else {
        box.classList.add('is-typing');
        schedule(ERASE);
      }
    }

    // Runs only while the line is on screen and the tab is open
    function update() {
      var shouldRun = inView && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        schedule(shown === 0 && !erasing ? START : 400);
      } else if (!shouldRun && running) {
        running = false;
        clearTimeout(timer);
        timer = null;
        box.classList.remove('is-typing');
      }
    }

    fitColors(0);
    box.classList.add('is-ready');

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        update();
      }).observe(box);
    }
    document.addEventListener('visibilitychange', update);

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { measure(); fitColors(index); }, 150);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { measure(); fitColors(index); });
    }

    update();
  })();

  /* ---------- Abstract and BibTeX panels ---------- */
  $$('[data-panel-toggle]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('is-open', open);
    });
  });

  /* ---------- Figure viewer ---------- */
  var viewer = $('#figure-viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    var plate = $('.viewer-plate', viewer);
    var caption = $('.viewer-caption', viewer);
    var closeBtn = $('.viewer-close', viewer);
    var lastTrigger = null;

    $$('a.pub-fig').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        lastTrigger = link;
        var thumb = $('img', link);
        var img = document.createElement('img');
        img.src = link.getAttribute('href');
        img.alt = thumb ? thumb.alt : '';
        img.decoding = 'async';
        plate.innerHTML = '';
        plate.appendChild(img);
        var tpl = $('template.fig-caption', link);
        if (tpl) caption.innerHTML = tpl.innerHTML;
        else caption.textContent = link.getAttribute('data-caption') || '';
        viewer.setAttribute('aria-label', caption.textContent || 'Figure');
        root.classList.add('viewer-open');
        viewer.showModal();
      });
    });

    var closeViewer = function () { if (viewer.open) viewer.close(); };
    if (closeBtn) closeBtn.addEventListener('click', closeViewer);
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    viewer.addEventListener('close', function () {
      root.classList.remove('viewer-open');
      plate.innerHTML = '';
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* ---------- Show PDF, CV and certificate buttons only when the file exists ---------- */
  /* Each file is checked once. The answer is true (uploaded), false (missing)
     or null (could not tell, for example offline or opened from disk). */
  var fileChecks = {};
  var fileExists = function (url) {
    if (!fileChecks[url]) {
      fileChecks[url] = fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (res) {
        if (res.ok) return true;
        if (res.status === 405 || res.status === 501) {
          return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok; });
        }
        return false;
      }).catch(function () { return null; });
    }
    return fileChecks[url];
  };

  /* A wrapper marked data-file-group (the CV block with its note) is shown together with its button */
  $$('[data-requires-file]').forEach(function (el) {
    var url = el.getAttribute('href');
    if (!url || !window.fetch) return;
    fileExists(url).then(function (ok) {
      if (!ok) return;
      el.classList.add('is-available');
      var group = el.closest ? el.closest('[data-file-group]') : null;
      if (group) group.classList.add('is-available');
    });
  });

  /* ---------- Paper titles open the PDF; the title stays plain text until the PDF is uploaded ---------- */
  $$('a[data-title-pdf]').forEach(function (link) {
    var url = link.getAttribute('href');
    if (!url || !window.fetch) return;
    fileExists(url).then(function (ok) {
      if (ok !== false) return;
      var parent = link.parentNode;
      while (link.firstChild) parent.insertBefore(link.firstChild, link);
      parent.removeChild(link);
    });
  });
})();
