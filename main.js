/* Kabo Tour and Travels: motion and interactions. Plain JS, works in every modern browser including iOS Safari. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var reduce = false;
  try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var range = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };

  /* Loader: plays once per visit */
  var loader = $('.loader');
  var seen = false;
  try { seen = sessionStorage.getItem('kaboIntro') === '1'; sessionStorage.setItem('kaboIntro', '1'); } catch (e) {}
  setTimeout(function () { loader && loader.classList.add('done'); }, seen || reduce ? 0 : 1900);

  /* Videos: load lazily, play only while visible, global pause */
  var paused = false;
  var vids = $$('video');
  function play(v) {
    if (paused) return;
    if (!v.src && v.dataset.src) v.src = v.dataset.src;
    v.muted = true; v.playsInline = true;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  if ('IntersectionObserver' in w) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) play(en.target); else en.target.pause(); });
    }, { rootMargin: '300px 0px' });
    vids.forEach(function (v) { vio.observe(v); });
  } else vids.forEach(play);
  var pb = $('.pause');
  var PAUSE = pb ? pb.innerHTML : '';
  var PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1l10 6-10 6z"></path></svg>';
  if (pb) pb.addEventListener('click', function () {
    paused = !paused;
    vids.forEach(function (v) { if (paused) v.pause(); else if (v.src) play(v); });
    pb.innerHTML = paused ? PLAY : PAUSE;
    pb.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
  });
  if (reduce) { paused = true; vids.forEach(function (v) { v.removeAttribute('autoplay'); }); }

  /* Reveal on scroll */
  var revealEls = $$('.rv, .mask, .clip, .orn, .track-in');
  if ('IntersectionObserver' in w && !reduce) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { rio.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add('in'); });

  /* Scroll engine */
  var hero = $('.hero'), pillars = $('.pillars'), head = $('.site-head'), bar = $('.progress'), cta = $('.cta-bar');
  var dest = $('.dest'), rail = $('.dest-rail'), hint = $('.rail-hint b');
  var pars = $$('.par'), bands = $$('[data-band]'), marq = $('.marq');
  var desk = w.matchMedia('(min-width:1100px)');
  var ticking = false;

  function update() {
    ticking = false;
    var vh = w.innerHeight, sy = w.scrollY || w.pageYOffset;
    var docH = d.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (docH > 0 ? sy / docH : 0) + ')';
    if (head) head.classList.toggle('solid', sy > vh * 0.6);

    /* Hero: zoom through the window, split headline, pillars rise */
    if (hero) {
      var r = hero.getBoundingClientRect();
      var total = hero.offsetHeight - vh;
      var p = reduce ? 1 : clamp(-r.top / (total || 1), 0, 1);
      hero.style.setProperty('--z', range(p, 0, 0.46).toFixed(4));
      hero.style.setProperty('--o', range(p, 0, 0.26).toFixed(4));
      hero.style.setProperty('--s', range(p, 0.42, 0.62).toFixed(4));
      var q = range(p, 0.5, 0.86);
      hero.style.setProperty('--q', q.toFixed(4));
      if (pillars) pillars.classList.toggle('live', q > 0.5);
    }

    /* Desktop: pinned sideways gallery. Phones and tablets swipe natively. */
    if (dest && rail) {
      if (desk.matches && !reduce) {
        var r2 = dest.getBoundingClientRect();
        var t2 = dest.offsetHeight - vh;
        var p2 = clamp(-r2.top / (t2 || 1), 0, 1);
        var dist = rail.scrollWidth - w.innerWidth;
        rail.style.transform = 'translate3d(' + (-p2 * Math.max(0, dist)).toFixed(1) + 'px,0,0)';
      } else rail.style.transform = '';
    }

    /* Parallax on photos and videos that are on screen */
    if (!reduce) pars.forEach(function (el) {
      var b = el.getBoundingClientRect();
      if (b.bottom < -100 || b.top > vh + 100) return;
      var c = (b.top + b.height / 2 - vh / 2) / vh;
      el.style.setProperty('--py', (c * -7).toFixed(2) + '%');
    });

    /* Slow zoom-out on full-bleed bands */
    if (!reduce) bands.forEach(function (el) {
      var b = el.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      el.style.setProperty('--b', range(vh - b.top, 0, vh + b.height * 0.6).toFixed(4));
      if (marq && el.contains(marq)) marq.style.setProperty('--m', range(vh - b.top, 0, vh + b.height).toFixed(4));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; w.requestAnimationFrame(update); } }
  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', onScroll);
  update();

  /* Swipe rail progress hint (phones, tablets) */
  if (rail && hint) rail.addEventListener('scroll', function () {
    var max = rail.scrollWidth - rail.clientWidth;
    var f = max > 0 ? rail.scrollLeft / max : 0;
    hint.style.transform = 'translateX(' + (f * 233) + '%)';
  }, { passive: true });

  /* Mobile menu */
  var mb = $('.menu-btn'), menu = $('.menu');
  function setMenu(open) {
    d.body.classList.toggle('menu-open', open);
    mb.setAttribute('aria-expanded', open); mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !open);
    d.body.style.overflow = open ? 'hidden' : '';
  }
  if (mb && menu) {
    mb.addEventListener('click', function () { setMenu(!d.body.classList.contains('menu-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }

  /* Spotlight tabs */
  var spots = [
    { name: 'Kashmir', title: 'KASHMIR', sub: 'Lakes, meadows and mountain air.', hl: 'Dal Lake · Gulmarg · Pahalgam' },
    { name: 'India', title: 'INDIA', sub: 'Backwaters, high deserts and more.', hl: 'Kerala · Ladakh · [more]' },
    { name: 'International', title: 'ABROAD', sub: 'Islands and cities further afield.', hl: 'Maldives · [more]' }
  ];
  var tabs = $$('.tab'), swap = $('.swap'), smedia = $$('.spot-media .xf');
  function setSpot(i) {
    tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i); });
    smedia.forEach(function (m, j) { m.style.opacity = j === i ? 1 : 0; if (j === i && m.tagName === 'VIDEO') play(m); });
    if (swap) swap.classList.add('out');
    setTimeout(function () {
      $$('[data-k]').forEach(function (el) { el.textContent = spots[i][el.getAttribute('data-k')]; });
      if (swap) swap.classList.remove('out');
    }, reduce ? 0 : 320);
  }
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { setSpot(i); }); });

  /* Experiences accordion with crossfading media */
  var accs = $$('.acc'), emedia = $$('.exp-media .xf'), cap = $('.exp-media .cap');
  function setExp(i) {
    accs.forEach(function (a, j) {
      var open = j === i, b = $('button', a);
      if (open) a.setAttribute('data-open', ''); else a.removeAttribute('data-open');
      b.setAttribute('aria-expanded', open);
      $('span', b).textContent = open ? '−' : '+';
    });
    emedia.forEach(function (m, j) { m.style.opacity = j === i ? 1 : 0; if (j === i && m.tagName === 'VIDEO') play(m); });
    if (cap) cap.textContent = $('button', accs[i]).firstChild.textContent;
  }
  accs.forEach(function (a, i) { $('button', a).addEventListener('click', function () { setExp(i); }); });

  /* Time in the valley (India Standard Time) */
  var clock = $('#clock');
  function tick() { try { clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }); } catch (e) {} }
  if (clock) { tick(); setInterval(tick, 1000); }
})();
