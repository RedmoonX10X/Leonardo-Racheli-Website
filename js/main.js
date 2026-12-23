/* ============================================================
   Leonardo Racheli — Portfolio · v4 "Liquid Glass"
   Vanilla JS, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  // Italian pages live in it/ and load js/it.js, which sets window.I18N.
  var ASSETS = root.lang === 'it' ? '../' : '';
  var L = function (s) { return (window.I18N && window.I18N[s]) || s; };

  /* ---------- 1. Ambient mesh + SVG refraction filter ---------- */
  function injectAmbient() {
    if (!document.querySelector('.ambient')) {
      var amb = document.createElement('div');
      amb.className = 'ambient';
      amb.setAttribute('aria-hidden', 'true');
      amb.innerHTML = '<span class="b1"></span><span class="b2"></span><span class="b3"></span><span class="b4"></span>';
      document.body.prepend(amb);
    }

    // SVG displacement filter used for true optical refraction on the dock,
    // popovers and modals. Only Chromium renders url() inside backdrop-filter;
    // Safari / Firefox keep the plain blur(24px) saturate(190%) fallback.
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML =
      '<filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="2" seed="11" result="noise"/>' +
      '<feGaussianBlur in="noise" stdDeviation="2.5" result="soft"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="soft" scale="34" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>';
    document.body.appendChild(svg);

    var isChromium = !!window.chrome && /Chrome|Chromium|Edg/.test(navigator.userAgent) && !/iPhone|iPad|iPod/.test(navigator.userAgent);
    var supportsUrl = window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#lg-refract)');
    if (isChromium && supportsUrl && !reduceMotion) root.classList.add('lg-refract');
  }

  /* ---------- 2. Photo slots: graceful placeholders ---------- */
  function initPhotos() {
    document.querySelectorAll('.photo img').forEach(function (img) {
      var mark = function () { img.closest('.photo').classList.add('is-empty'); };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) mark();
      img.addEventListener('error', mark);
      img.addEventListener('load', function () { img.closest('.photo').classList.remove('is-empty'); });
    });
  }

  /* ---------- 3. Staggered scroll reveals ---------- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal, .reveal-stagger');
    var show = function (el) {
      el.classList.add('visible');
      if (el.classList.contains('reveal-stagger')) setTimeout(function () { el.classList.add('done'); }, 1200);
    };
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach(show); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. Specular shine follows the cursor ---------- */
  function initShine() {
    if (!finePointer || reduceMotion) return;
    var raf = null, lastEvt = null;
    document.addEventListener('pointermove', function (e) {
      lastEvt = e;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var el = lastEvt.target.closest && lastEvt.target.closest('.shine');
        if (!el) return;
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mouse-x', (lastEvt.clientX - r.left) + 'px');
        el.style.setProperty('--mouse-y', (lastEvt.clientY - r.top) + 'px');
      });
    }, { passive: true });
  }

  /* ---------- 5. Dock: sliding active pill ---------- */
  function initDock() {
    var nav = document.querySelector('.dock-nav');
    if (!nav) return;
    var ind = nav.querySelector('.dock-indicator');
    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    var active = nav.querySelector('a.active');
    if (!ind || !active) return;

    var place = function (a, animate) {
      if (!animate) ind.style.transition = 'none';
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      if (!animate) { ind.offsetWidth; ind.style.transition = ''; }
    };

    var prevIdx = parseInt(sessionStorage.getItem('dockIdx'), 10);
    var curIdx = links.indexOf(active);
    if (!reduceMotion && !isNaN(prevIdx) && links[prevIdx] && prevIdx !== curIdx) {
      place(links[prevIdx], false);
      ind.classList.add('ready');
      requestAnimationFrame(function () { requestAnimationFrame(function () { place(active, true); }); });
    } else {
      place(active, false);
      ind.classList.add('ready');
    }
    links.forEach(function (a, i) {
      a.addEventListener('click', function () { sessionStorage.setItem('dockIdx', String(curIdx)); });
    });
    window.addEventListener('resize', function () { place(active, false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(active, false); });
  }

  /* ---------- 6. Liquid Glass skill popover ---------- */
  function initSkillPopover() {
    var chips = document.querySelectorAll('[data-desc]');
    if (!chips.length) return;
    var pop = document.createElement('div');
    pop.className = 'lg-popover';
    pop.id = 'lg-popover';
    pop.setAttribute('role', 'tooltip');
    pop.innerHTML = '<b></b><span></span>';
    document.body.appendChild(pop);
    var current = null, hideTimer = null, lastShow = 0;

    var position = function (chip) {
      var r = chip.getBoundingClientRect();
      var pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 10;
      var x = r.left + r.width / 2 - pw / 2;
      x = Math.max(12, Math.min(x, window.innerWidth - pw - 12));
      var above = r.top - ph - gap > 12;
      var y = above ? r.top - ph - gap : r.bottom + gap;
      pop.style.setProperty('--px', Math.round(x) + 'px');
      pop.style.setProperty('--py', Math.round(y) + 'px');
      pop.style.setProperty('--ox', Math.round(r.left + r.width / 2 - x) + 'px');
      pop.style.setProperty('--oy', above ? '100%' : '0%');
    };
    var show = function (chip) {
      clearTimeout(hideTimer);
      if (current && current !== chip) current.setAttribute('aria-expanded', 'false');
      current = chip;
      lastShow = Date.now();
      pop.querySelector('b').textContent = chip.getAttribute('data-title') || chip.textContent.trim();
      pop.querySelector('span').textContent = chip.getAttribute('data-desc');
      chip.setAttribute('aria-expanded', 'true');
      chip.setAttribute('aria-describedby', 'lg-popover');
      position(chip);
      pop.classList.add('show');
    };
    var hide = function () {
      pop.classList.remove('show');
      if (current) { current.setAttribute('aria-expanded', 'false'); current.removeAttribute('aria-describedby'); }
      current = null;
    };

    chips.forEach(function (chip) {
      chip.setAttribute('aria-expanded', 'false');
      chip.addEventListener('mouseenter', function () { if (finePointer) show(chip); });
      chip.addEventListener('mouseleave', function () { if (finePointer) hideTimer = setTimeout(hide, 80); });
      chip.addEventListener('focus', function () { show(chip); });
      chip.addEventListener('blur', function () { hideTimer = setTimeout(hide, 80); });
      chip.addEventListener('click', function (e) {
        e.stopPropagation();
        if (current === chip && !finePointer && Date.now() - lastShow > 350) hide(); else show(chip);
      });
    });
    document.addEventListener('click', function () { if (current) hide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) hide(); });
    window.addEventListener('scroll', function () { if (current) position(current); }, { passive: true });
    window.addEventListener('resize', function () { if (current) position(current); });
  }

  /* ---------- 7. Modal: PDF letters + image lightbox ---------- */
  var modal, modalTitle, modalBody, lastFocus;
  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="modal-panel">' +
      '<div class="modal-top"><p class="modal-title"></p><span class="modal-actions"></span>' +
      '<button class="modal-close" type="button" aria-label="' + L('Close') + '">✕</button></div>' +
      '<div class="modal-body"></div></div>';
    document.body.appendChild(modal);
    modalTitle = modal.querySelector('.modal-title');
    modalBody = modal.querySelector('.modal-body');
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    modal.querySelector('.modal-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  }
  function openModal(title, html, actionsHtml) {
    if (!modal) buildModal();
    lastFocus = document.activeElement;
    modalTitle.textContent = title;
    modal.querySelector('.modal-actions').innerHTML = actionsHtml || '';
    modalBody.innerHTML = html;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    initPhotos();
    setTimeout(function () { modal.querySelector('.modal-close').focus(); }, 50);
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(function () { if (!modal.classList.contains('open')) modalBody.innerHTML = ''; }, 350);
    if (lastFocus) lastFocus.focus();
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function initModals() {
    // PDF letters: <button data-pdf="cv/recommendations/x.pdf" data-title="...">
    document.querySelectorAll('[data-pdf]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-pdf');
        var title = btn.getAttribute('data-title') || L('Recommendation letter');
        openModal(title,
          '<iframe src="' + esc(src) + '#view=FitH" title="' + esc(title) + '"></iframe>',
          '<a class="btn btn-glass" style="padding:8px 14px;font-size:13px" href="' + esc(src) + '" download>' + L('Download PDF') + '</a>');
      });
    });
    // Image lightbox: <button data-lightbox data-src="images/x.jpg" data-caption="..." data-kicker="...">
    document.querySelectorAll('[data-lightbox]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-src');
        var cap = btn.getAttribute('data-caption') || '';
        var kicker = btn.getAttribute('data-kicker') || '';
        var ph = btn.querySelector('.photo');
        var phStyle = ph ? (ph.getAttribute('style') || '') : '';
        var phClass = ph ? ph.className.replace('is-empty', '') : 'photo';
        var glyph = btn.querySelector('.ph-glyph');
        openModal(kicker || cap,
          '<div class="' + esc(phClass) + ' lb-ph" data-label="' + esc(src) + '" style="' + esc(phStyle) + '">' +
          '<img class="lb-img" src="' + esc(src) + '" alt="' + esc(cap) + '">' +
          (glyph ? '<span class="ph-glyph">' + glyph.innerHTML + '</span>' : '') + '</div>' +
          (cap ? '<p class="lb-cap">' + (kicker ? '<small>' + esc(kicker) + '</small>' : '') + esc(cap) + '</p>' : ''));
      });
    });
  }

  /* ---------- 8. My Journey: stacked, scroll-driven path ---------- */

  /* ---------- Tools: grid, chips and spinning globe ---------- */
  function toolTile(t) {
    var sp = document.createElement('span'); sp.className = 'tl';
    var em = document.createElement('em'); em.textContent = t.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2); sp.appendChild(em);
    var img = new Image(); img.alt = ''; img.src = ASSETS + 'images/tools/' + t.file + '.png';
    img.onload = function () { sp.classList.add('ok'); };
    img.onerror = function () {
      if (img.src.slice(-4) === '.png') { img.src = ASSETS + 'images/tools/' + t.file + '.svg'; } else { img.remove(); }
    };
    sp.appendChild(img);
    return sp;
  }
  function initTools() {
    var T = window.TOOLS || [];
    if (!T.length) return;
    var grid = document.querySelector('[data-tool-grid]');
    if (grid) T.forEach(function (t) {
      var li = document.createElement('li'); li.className = 'tool';
      li.appendChild(toolTile(t)); var b = document.createElement('b'); b.textContent = t.name; li.appendChild(b);
      grid.appendChild(li);
    });
    document.querySelectorAll('[data-project-tools]').forEach(function (ul) {
      ul.getAttribute('data-project-tools').split(',').forEach(function (key) {
        key = key.trim(); if (!key) return;
        var t = T.concat(window.TOOLS_EXTRA || []).filter(function (x) { return x.file === key; })[0] || { name: key, file: key };
        var li = document.createElement('li'); li.className = 'tool'; if (t.desc) li.setAttribute('data-tip', t.desc);
        li.appendChild(toolTile(t)); var b = document.createElement('b'); b.textContent = t.name; li.appendChild(b); ul.appendChild(li);
      });
    });
    document.querySelectorAll('[data-tool-icons]').forEach(function (box) {
      box.getAttribute('data-tool-icons').split(',').forEach(function (key) {
        key = key.trim(); if (!key) return;
        var t = T.concat(window.TOOLS_EXTRA || []).filter(function (x) { return x.file === key; })[0] || { name: key, file: key };
        var c = document.createElement('span'); c.className = 'tool-ico'; c.setAttribute('data-tip', t.name + (t.desc ? ': ' + t.desc : '')); c.setAttribute('aria-label', t.name);
        c.appendChild(toolTile(t)); box.appendChild(c);
      });
    });
    var chips = document.querySelector('[data-tool-chips]');
    if (chips) T.forEach(function (t) {
      var c = document.createElement('span'); c.className = 'chip chip-sm tool-chip';
      c.className = 'tool-ico'; c.setAttribute('data-tip', t.name + ': ' + (t.desc || '')); c.setAttribute('tabindex', '0'); c.setAttribute('aria-label', t.name + ': ' + (t.desc || '')); c.appendChild(toolTile(t)); chips.appendChild(c);
    });
    var globe = document.querySelector('[data-globe]');
    if (!globe) return;
    var wire = document.createElement('div'); wire.className = 'globe-wire'; wire.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 6; k++) { var r = document.createElement('i'); r.style.transform = 'rotateY(' + (k * 30) + 'deg)'; wire.appendChild(r); }
    globe.appendChild(wire);
    var hov = -1;
    var tip = document.createElement('div'); tip.className = 'g-tip'; tip.setAttribute('role', 'status'); globe.appendChild(tip);
    var showTip = function (t) { tip.innerHTML = ''; var b = document.createElement('b'); b.textContent = t.name; var sp = document.createElement('span'); sp.textContent = t.desc || ''; tip.appendChild(b); tip.appendChild(sp); tip.classList.add('on'); };
    var n = T.length, nodes = [], pts = [];
    T.forEach(function (t, i) {
      var y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * rr, y, Math.sin(th) * rr]);
      var d = document.createElement('div'); d.className = 'g-tile'; d.setAttribute('aria-label', t.name + ': ' + (t.desc || ''));
      d.addEventListener('pointerenter', function () { hov = i; showTip(t); });
      d.addEventListener('pointerleave', function () { if (hov === i) { hov = -1; tip.classList.remove('on'); } });
      d.appendChild(toolTile(t)); var s = document.createElement('small'); s.textContent = t.name; d.appendChild(s);
      globe.appendChild(d); nodes.push(d);
    });
    var ay = 0, ax = -0.35, vy = 0.004, vx = 0, drag = false, lx = 0, ly = 0, visible = true, size = 0;
    var measure = function () { size = globe.clientWidth; globe.style.setProperty('--tile', Math.round(size * 0.105) + 'px'); };
    measure(); window.addEventListener('resize', measure);
    var draw = function () {
      var R = size * 0.38, cx = size / 2, cy = size / 2;
      var cyw = Math.cos(ay), syw = Math.sin(ay), cp = Math.cos(ax), sp = Math.sin(ax);
      for (var i = 0; i < n; i++) {
        var p = pts[i];
        var x1 = p[0] * cyw + p[2] * syw, z1 = -p[0] * syw + p[2] * cyw;
        var y1 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
        var depth = (z2 + 1) / 2, sc = 0.55 + 0.6 * depth;
        var el = nodes[i];
        el.style.transform = 'translate3d(' + (cx + x1 * R).toFixed(1) + 'px,' + (cy + y1 * R).toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
        el.style.opacity = (0.28 + 0.72 * depth).toFixed(2);
        el.style.zIndex = Math.round(depth * 100);
        el.classList.toggle('front', depth > 0.62);
      }
    };
    draw();
    if (reduceMotion) return;
    globe.addEventListener('pointerdown', function (e) { drag = true; lx = e.clientX; ly = e.clientY; globe.setPointerCapture(e.pointerId); globe.classList.add('grab'); });
    globe.addEventListener('pointermove', function (e) { if (!drag) return; vy = (e.clientX - lx) * 0.0016; vx = (e.clientY - ly) * 0.0016; ay += (e.clientX - lx) * 0.006; ax = Math.max(-1.1, Math.min(1.1, ax + (e.clientY - ly) * 0.006)); lx = e.clientX; ly = e.clientY; });
    var up = function () { drag = false; globe.classList.remove('grab'); };
    globe.addEventListener('pointerup', up); globe.addEventListener('pointercancel', up);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(globe);
    (function loop() {
      if (visible && !document.hidden) {
        if (!drag && hov < 0) { ay += vy; ax += vx; vx *= 0.95; vy += (0.004 - vy) * 0.02; ax += (-0.35 - ax) * 0.01; }
        draw();
      }
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Goals: year-by-year sliding track ---------- */
  function initYears() {
    var track = document.querySelector('[data-years]');
    if (!track) return;
    var panels = track.querySelectorAll('.year-panel');
    var btns = document.querySelectorAll('.year-nav [data-year]');
    var go = function (i) {
      i = Math.max(0, Math.min(panels.length - 1, i));
      track.scrollTo({ left: panels[i].offsetLeft - track.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    var cur = function () { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); };
    btns.forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-year')); }); });
    document.querySelectorAll('.year-nav [data-yd]').forEach(function (b) { b.addEventListener('click', function () { go(cur() + (+b.getAttribute('data-yd'))); }); });
    track.addEventListener('scroll', function () {
      var c = cur(); btns.forEach(function (b, i) { b.classList.toggle('on', i === c); });
    }, { passive: true });
  }

  function initJourney() {
    var stops = Array.prototype.slice.call(document.querySelectorAll('.stop'));
    if (!stops.length) return;
    // Letter-by-letter city names, ghost numbers, scroll hint, pointer parallax
    stops.forEach(function (s, i) {
      s.setAttribute('data-n', ('0' + (i + 1)).slice(-2));
      var n = s.querySelector('.stop-name');
      if (n && !n.querySelector('.ch')) {
        var txt = n.textContent; n.setAttribute('aria-label', txt); n.textContent = '';
        txt.split('').forEach(function (c, k) {
          var sp = document.createElement('span'); sp.className = 'ch'; sp.setAttribute('aria-hidden', 'true');
          sp.style.setProperty('--k', k); sp.textContent = c === ' ' ? '\u00a0' : c; n.appendChild(sp);
        });
      }
      if (!reduceMotion) {
        s.addEventListener('pointermove', function (e) {
          var r = s.getBoundingClientRect();
          s.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
          s.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
      }
    });
    var hint = document.createElement('div'); hint.className = 'stop-hint'; hint.innerHTML = L('Scroll') + '<i></i>';
    stops[0].appendChild(hint);
    var routeLinks = Array.prototype.slice.call(document.querySelectorAll('.route a'));
    var bar = document.querySelector('.route-bar i');
    var mobile = window.matchMedia('(max-width: 759px)');

    // Reveal each stop's content when it comes into view
    if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.3 });
      stops.forEach(function (s) { io.observe(s); });
    } else {
      stops.forEach(function (s) { s.classList.add('in'); });
    }

    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      var active = 0;
      stops.forEach(function (s, i) {
        var r = s.getBoundingClientRect();
        if (r.top < vh * 0.55) active = i;
        if (reduceMotion) return;
        s.style.setProperty('--sp', Math.max(-1, Math.min(1, r.top / vh)).toFixed(3));
        // parallax on the photo
        var bg = s.firstElementChild;
        if (r.bottom > 0 && r.top < vh) {
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          bg.style.setProperty('--py', (p * -60).toFixed(1) + 'px');
        }
        // older stops shrink and dim as the next one slides over them
        var next = stops[i + 1];
        if (next && !mobile.matches) {
          var nTop = next.getBoundingClientRect().top;
          var stick = parseFloat(getComputedStyle(next).top) || 0;
          var t = 1 - Math.min(Math.max((nTop - stick) / (vh * 0.7), 0), 1);
          s.style.transform = 'scale(' + (1 - 0.05 * t).toFixed(4) + ')';
          s.style.setProperty('--dim', (0.55 * t).toFixed(3));
        } else { s.style.transform = ''; s.style.setProperty('--dim', 0); }
      });
      routeLinks.forEach(function (l, i) { l.classList.toggle('on', i === active); });
      if (bar) {
        var first = stops[0].getBoundingClientRect().top;
        var last = stops[stops.length - 1].getBoundingClientRect();
        var total = (last.bottom - first) - vh * 0.5;
        var prog = Math.min(Math.max((vh * 0.35 - first) / Math.max(total, 1), 0), 1);
        bar.parentNode.style.setProperty('--p', prog.toFixed(3));
        bar.style.setProperty('--p', prog.toFixed(3));
      }
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- 8b. Recommendation filter ---------- */
  function initRecs() {
    var fs = document.querySelectorAll('.rec-f');
    if (!fs.length) return;
    var cards = document.querySelectorAll('.rec-masonry .quote');
    fs.forEach(function (f) {
      f.addEventListener('click', function () {
        var q = f.getAttribute('data-q');
        fs.forEach(function (x) { x.classList.toggle('on', x === f); });
        cards.forEach(function (c) {
          var show = q === 'all' || c.getAttribute('data-q') === q;
          c.hidden = !show;
          if (show) { c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; }
        });
      });
    });
  }

  /* ---------- 9. Light / dark switch ---------- */
  function initTheme() {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    var meta = document.querySelector('meta[name="theme-color"]');
    var apply = function (t) {
      root.setAttribute('data-theme', t);
      btn.setAttribute('aria-label', L(t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
      if (meta) meta.setAttribute('content', t === 'dark' ? '#0A1214' : '#F7F7F5');
    };
    apply(root.getAttribute('data-theme') || 'light');
    btn.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(t);
      try { localStorage.setItem('theme', t); } catch (e) {}
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    injectAmbient();
    initPhotos();
    initReveal();
    initShine();
    initDock();
    initSkillPopover();
    initModals();
    initJourney();
    initTools();
    initYears();
    initRecs();
    initTheme();
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
