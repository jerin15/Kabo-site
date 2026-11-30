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

/* =========================================================
   Futuristic layer: living lake, four seasons, journey builder, cursor
   ========================================================= */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = false; try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var LEAF = 'M50 98V72M50 72C40 74 22 82 12 76C20 70 22 64 18 58C10 58 4 52 2 46C12 46 20 44 24 38C18 30 18 20 22 12C30 20 36 24 42 24C42 16 46 8 50 2C54 8 58 16 58 24C64 24 70 20 78 12C82 20 82 30 76 38C80 44 88 46 98 46C96 52 90 58 82 58C78 64 80 70 88 76C78 82 60 74 50 72Z';
  var inView = function (el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < w.innerHeight; };

  /* ---------- Living lake ---------- */
  (function () {
    var win = d.querySelector('.win'), cv = d.querySelector('.lake-gl'), vid = d.querySelector('.hero-vid'), stage = d.querySelector('.hero .stage');
    if (!win || !cv || !vid || reduce) { d.documentElement.classList.add('no-gl'); return; }
    var gl = null;
    try { gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); } catch (e) {}
    if (!gl) { d.documentElement.classList.add('no-gl'); return; }
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
    var FS = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 sc;uniform float time;uniform vec4 r[12];uniform float asp;' +
      'void main(){vec2 uv=v;vec2 dd=vec2(0.);float hl=0.;' +
      'for(int i=0;i<12;i++){vec4 q=r[i];if(q.z<0.)continue;float age=time-q.z;if(age>4.5)continue;' +
      'vec2 dv=uv-q.xy;dv.x*=asp;float dist=length(dv);float ring=age*.34;float wv=exp(-pow((dist-ring)*13.,2.))*exp(-age*.95)*q.w;' +
      'float s=sin((dist-ring)*85.)*wv;dd+=normalize(dv+1e-5)*s*.013;hl+=s;}' +
      'dd+=vec2(sin(uv.y*40.+time*1.2),cos(uv.x*34.+time*.9))*.0011;' +
      'vec3 c=texture2D(t,(uv+dd-.5)*sc+.5).rgb;c+=hl*.16*vec3(1.,.93,.8);gl_FragColor=vec4(c,1.);}';
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { d.documentElement.classList.add('no-gl'); return; }
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { d.documentElement.classList.add('no-gl'); return; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    var uSc = gl.getUniformLocation(pr, 'sc'), uT = gl.getUniformLocation(pr, 'time'), uR = gl.getUniformLocation(pr, 'r'), uA = gl.getUniformLocation(pr, 'asp');
    var rip = new Float32Array(48); for (var i = 0; i < 48; i++) rip[i] = -1;
    var ri = 0, last = 0, auto = 0, ready = false, t0 = performance.now();
    var now = function () { return (performance.now() - t0) / 1000; };
    function add(x, y, s) { rip.set([x, y, now(), s], ri * 4); ri = (ri + 1) % 12; }
    function size() { var dp = Math.min(w.devicePixelRatio || 1, 2) * 1.5; cv.width = Math.round(win.offsetWidth * dp); cv.height = Math.round(win.offsetHeight * dp); gl.viewport(0, 0, cv.width, cv.height); }
    size(); w.addEventListener('resize', size);
    function at(x, y, s, throttle) {
      var b = cv.getBoundingClientRect(); var u = (x - b.left) / b.width, v = (y - b.top) / b.height;
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      var t = now(); if (throttle && t - last < .07) return; last = t; add(u, v, s);
    }
    stage.addEventListener('pointermove', function (e) { at(e.clientX, e.clientY, .55, true); });
    stage.addEventListener('pointerdown', function (e) { at(e.clientX, e.clientY, 1.6, false); });
    stage.addEventListener('touchmove', function (e) { var p = e.touches[0]; if (p) at(p.clientX, p.clientY, .6, true); }, { passive: true });
    var running = true;
    if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { running = es[0].isIntersecting; if (running) loop(); }).observe(stage);
    var raf = 0;
    function loop() {
      cancelAnimationFrame(raf);
      if (!running) return;
      var t = now();
      if (vid.readyState >= 2 && vid.videoWidth) {
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid); } catch (e) { d.documentElement.classList.add('no-gl'); return; }
        if (!ready) { ready = true; d.documentElement.classList.add('gl-on'); }
      }
      if (t - auto > 2.6 && t - last > 2.2) { auto = t; add(.3 + Math.random() * .4, .35 + Math.random() * .35, .7); }
      if (ready) {
        var ca = cv.width / cv.height, va = vid.videoWidth / vid.videoHeight;
        gl.uniform2f(uSc, ca > va ? 1 : ca / va, ca > va ? va / ca : 1);
        gl.uniform1f(uA, ca); gl.uniform1f(uT, t); gl.uniform4fv(uR, rip);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      raf = requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------- Four seasons ---------- */
  (function () {
    var sec = d.getElementById('seasons'); if (!sec) return;
    var imgs = [].slice.call(sec.querySelectorAll('.s-img')), btns = [].slice.call(sec.querySelectorAll('.dial button')), pill = sec.querySelector('.pill');
    var nameEl = sec.querySelector('.s-name'), lineEl = sec.querySelector('.s-line'), numEl = sec.querySelector('.s-num');
    var S = [
      { n: 'Spring', l: 'Tulip gardens open below the hills, and the valley wakes in colour.', k: 'petal', c: ['#E8467A', '#F49AB8', '#FFFFFF'] },
      { n: 'Summer', l: 'Meadows turn green to the horizon. Ponies, rivers and long golden evenings.', k: 'pollen', c: ['#FFE9A8', '#FFF6D8'] },
      { n: 'Autumn', l: 'The chinars burn copper and rust, and the lanes fill with falling leaves.', k: 'leaf', c: ['#B4532A', '#D9A441', '#8C3B1E'] },
      { n: 'Winter', l: 'Snow settles on the shikaras. Kahwa steams, and the valley goes quiet.', k: 'snow', c: ['#FFFFFF', '#E6EEF5'] }
    ];
    var si = -1;
    function placePill() { var b = btns[Math.max(si, 0)]; if (!b || !pill) return; pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; }
    function set(i) {
      if (i === si) return; si = i;
      imgs.forEach(function (m, j) { m.classList.toggle('on', j === i); if (j === i) m.loading = 'eager'; });
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
      nameEl.textContent = S[i].n; lineEl.textContent = S[i].l; if (numEl) numEl.textContent = '0' + (i + 1);
      if (!reduce && nameEl.animate) nameEl.animate([{ opacity: 0, transform: 'translateY(30px)', filter: 'blur(10px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' });
      placePill(); spawnAll();
    }
    btns.forEach(function (b, i) { b.addEventListener('click', function () {
      var top = sec.offsetTop + (sec.offsetHeight - w.innerHeight) * (i + .5) / 4;
      w.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' }); set(i);
    }); });
    function onScroll() { var r = sec.getBoundingClientRect(); var span = sec.offsetHeight - w.innerHeight; if (span <= 0) return; var p = Math.min(.999, Math.max(0, -r.top / span)); set(Math.floor(p * 4)); }
    w.addEventListener('scroll', onScroll, { passive: true });
    w.addEventListener('resize', function () { placePill(); fsize(); });

    var fx = sec.querySelector('.s-fx'), cx = fx.getContext('2d'), W = 0, H = 0, parts = [];
    var leafPath = w.Path2D ? new Path2D(LEAF) : null;
    function fsize() { var dp = Math.min(w.devicePixelRatio || 1, 2); W = fx.clientWidth; H = fx.clientHeight; fx.width = W * dp; fx.height = H * dp; cx.setTransform(dp, 0, 0, dp, 0, 0); }
    function spawn(top) { var s = S[Math.max(si, 0)]; return { k: s.k, c: s.c[Math.floor(Math.random() * s.c.length)], x: Math.random() * W, y: top ? -20 - Math.random() * H * .3 : Math.random() * H, z: .4 + Math.random() * .9, a: Math.random() * 6.28, va: (Math.random() - .5) * .04, ph: Math.random() * 6.28 }; }
    function spawnAll() { var n = W < 700 ? 40 : 85; parts = []; for (var i = 0; i < n; i++) parts.push(spawn(false)); }
    fsize(); set(0); requestAnimationFrame(placePill);
    if (reduce) return;
    (function tick() {
      if (inView(sec)) {
        cx.clearRect(0, 0, W, H);
        var t = performance.now() / 1000;
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], k = p.k;
          var fall = k === 'snow' ? .6 : k === 'pollen' ? -.15 : k === 'leaf' ? 1.1 : .8;
          p.y += fall * p.z; p.x += Math.sin(t * .8 + p.ph) * (k === 'pollen' ? .35 : .7) * p.z + (k === 'leaf' ? .3 : 0); p.a += p.va;
          if (p.y > H + 30 || p.y < -40 || p.x > W + 40) { parts[i] = spawn(k !== 'pollen'); if (k === 'pollen') parts[i].y = H + 10; continue; }
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = k === 'pollen' ? .55 + .45 * Math.sin(t * 2 + p.ph) : .85; cx.fillStyle = p.c;
          if (k === 'snow') { cx.beginPath(); cx.arc(0, 0, 2.2 * p.z, 0, 6.28); cx.fill(); }
          else if (k === 'pollen') { cx.shadowColor = p.c; cx.shadowBlur = 8; cx.beginPath(); cx.arc(0, 0, 1.6 * p.z, 0, 6.28); cx.fill(); }
          else if (k === 'leaf' && leafPath) { var s2 = .22 * p.z; cx.scale(s2, s2 * Math.cos(t * 2 + p.ph)); cx.translate(-50, -50); cx.fill(leafPath); }
          else { cx.scale(1, Math.cos(t * 2.4 + p.ph)); cx.beginPath(); cx.ellipse(0, 0, 6 * p.z, 3.4 * p.z, 0, 0, 6.28); cx.fill(); }
          cx.restore();
        }
      }
      requestAnimationFrame(tick);
    })();
  })();

  /* ---------- Journey builder (sample content) ---------- */
  (function () {
    var root = d.getElementById('builder'); if (!root) return;
    var card = root.querySelector('.jb-card'), range = root.querySelector('#jb-nights'), out = root.querySelector('.jb-range output'), go = root.querySelector('.jb-go');
    root.querySelectorAll('.jb-chips').forEach(function (g) { g.addEventListener('click', function (e) { var b = e.target.closest('.jb-chip'); if (!b) return; g.querySelectorAll('.jb-chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }); });
    range.addEventListener('input', function () { out.textContent = range.value; });
    var pick = function (g) { return root.querySelector('[data-g=' + g + '] [aria-pressed=true]').textContent; };
    var plan = {
      'Slow and romantic': [['Srinagar', 'Houseboat check-in and a sunset shikara on Dal Lake'], ['Srinagar', 'Mughal gardens, then kahwa by the water'], ['Gulmarg', 'Gondola to the high meadows'], ['Pahalgam', 'Riverside walks in the pine valley'], ['Srinagar', 'Dawn at the floating market'], ['Sonamarg', 'A quiet day trip to the meadow of gold']],
      'Family': [['Srinagar', 'Houseboat stay and a gentle shikara ride'], ['Srinagar', 'Gardens in bloom and a picnic lunch'], ['Gulmarg', 'Gondola ride and pony trails'], ['Pahalgam', 'Valley picnics and easy river walks'], ['Pahalgam', 'A slower day for little legs'], ['Srinagar', 'Old city crafts and a wazwan dinner']],
      'Adventure': [['Srinagar', 'Arrive and settle on the lake'], ['Sonamarg', 'Glacier walk and alpine views'], ['Gulmarg', 'High trails, or skiing in winter'], ['Pahalgam', 'Pony trek into the side valleys'], ['Pahalgam', 'Alpine lake hike with a guide'], ['Srinagar', 'Rest day and a last shikara at dusk']]
    };
    var heads = { Spring: '06-tulip-garden.jpg', Summer: '05-pahalgam-meadow.jpg', Autumn: '19-autumn-chinars.jpg', Winter: '20-winter-shikaras.jpg' };
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    go.addEventListener('click', function () {
      var mood = pick('mood'), season = pick('season'), n = +range.value, base = plan[mood];
      var days = []; for (var i = 0; i < n; i++) days.push(base[i % base.length]);
      var stops = []; days.forEach(function (x) { if (stops.indexOf(x[0]) < 0) stops.push(x[0]); });
      var xs = stops.map(function (_, i) { return 20 + i * (560 / Math.max(1, stops.length - 1)); });
      var path = xs.map(function (x, i) { return i ? 'Q ' + ((xs[i - 1] + x) / 2) + ' ' + (i % 2 ? 6 : 58) + ' ' + x + ' 32' : 'M ' + x + ' 32'; }).join(' ');
      var summary = n + ' nights, ' + season + ', ' + mood + ': ' + stops.join(' to ');
      var q = 'plan-your-trip.html?destination=' + encodeURIComponent('Kashmir: ' + stops.join(', ')) + '&when=' + encodeURIComponent(season) + '&nights=' + n + '&mood=' + encodeURIComponent(mood) + '&message=' + encodeURIComponent('I designed this on your website: ' + summary + '.');
      card.classList.remove('live');
      card.innerHTML = '<div class="jb-head" style="background-image:url(' + heads[season] + ')"><h3>' + esc(n) + ' nights · ' + esc(season) + ' in Kashmir</h3></div>' +
        '<div class="jb-body"><p class="lbl" style="margin:0">' + esc(mood) + ' · sample journey</p>' +
        '<svg class="jb-route" viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true"><path class="ghost" d="' + path + '"></path><path class="draw" d="' + path + '"></path>' + xs.map(function (x) { return '<circle cx="' + x + '" cy="32" r="5"></circle>'; }).join('') + '</svg>' +
        '<p class="jb-stops">' + stops.map(esc).join(' → ') + '</p><ul class="jb-days">' +
        days.map(function (x, i) { return '<li style="transition-delay:' + (300 + i * 110) + 'ms"><b>Day ' + (i + 1) + '</b><div><strong>' + esc(x[0]) + '</strong><span>' + esc(x[1]) + '</span></div></li>'; }).join('') +
        '</ul><div class="jb-foot"><span class="note">A sample to start the conversation. Kabo tailors the real plan.</span><a class="btn btn-ivory" href="' + q + '">Send to Kabo →</a></div></div>';
      requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add('live'); }); });
      if (w.innerWidth < 1100) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  })();

  /* ---------- Cursor + magnetic buttons (mouse only) ---------- */
  (function () {
    if (!w.matchMedia || !w.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var dot = d.querySelector('.cur'), ring = d.querySelector('.cur-ring'); if (!dot || !ring) return;
    var mx = -100, my = -100, rx = mx, ry = my;
    w.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = 'translate(' + (mx - 4) + 'px,' + (my - 4) + 'px)'; }, { passive: true });
    (function follow() { rx += (mx - rx) * .16; ry += (my - ry) * .16; ring.style.transform = 'translate(' + (rx - ring.offsetWidth / 2) + 'px,' + (ry - ring.offsetHeight / 2) + 'px)'; requestAnimationFrame(follow); })();
    d.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('a,button,input,label')) ring.classList.add('big'); });
    d.addEventListener('pointerout', function (e) { if (e.target.closest && e.target.closest('a,button,input,label')) ring.classList.remove('big'); });
    if (reduce) return;
    d.querySelectorAll('.magnetic, .cta-bar .btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .2) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)'; });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  })();
})();

/* =========================================================
   Miralago-inspired layer: film, ambient sound, newsletter
   ========================================================= */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = false; try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- Watch the film: a reel of Kashmir clips ---------- */
  (function () {
    var btn = d.querySelector('.film-btn'), box = d.querySelector('.film'); if (!btn || !box) return;
    var v = box.querySelector('.film-v'), cap = box.querySelector('.film-cap'), dots = box.querySelector('.film-dots'), x = box.querySelector('.film-x');
    var heroSrc = (d.querySelector('.hero-vid') || {}).getAttribute ? d.querySelector('.hero-vid').getAttribute('data-src') : '';
    var base = heroSrc ? heroSrc.replace(/[^/]*$/, '') : '';
    var reel = [
      ['v1-hero-nigeen.mp4', 'Nigeen Lake, Srinagar'],
      ['v2-spotlight-dal.mp4', 'Dal Lake beneath the Zabarwan'],
      ['v4-culture-boatman.mp4', 'A boatman at first light'],
      ['v3-nature-valley.mp4', 'The pine valleys'],
      ['v6-autumn-chinar.mp4', 'Autumn chinars by the river'],
      ['v5-snow-shikaras.mp4', 'Winter on the shikaras']
    ];
    dots.innerHTML = reel.map(function () { return '<i><b></b></i>'; }).join('');
    var bars = [].slice.call(dots.querySelectorAll('i')), idx = 0, lastFocus = null, raf = 0;
    function show(i) {
      idx = i;
      bars.forEach(function (b, j) { b.classList.toggle('done', j < i); b.firstChild.style.transform = j < i ? 'scaleX(1)' : 'scaleX(0)'; });
      v.classList.add('fade');
      setTimeout(function () {
        v.src = base + reel[i][0]; v.muted = true; v.playsInline = true;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        cap.textContent = reel[i][1];
        if (!reduce && cap.animate) cap.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' });
        v.classList.remove('fade');
      }, 350);
    }
    function progress() { var b = bars[idx]; if (b && v.duration) b.firstChild.style.transform = 'scaleX(' + Math.min(1, v.currentTime / Math.min(v.duration, 9)) + ')'; raf = requestAnimationFrame(progress); }
    v.addEventListener('timeupdate', function () { if (v.currentTime >= 9) next(); });
    v.addEventListener('ended', next);
    function next() { if (box.hidden) return; show((idx + 1) % reel.length); }
    function open() {
      lastFocus = d.activeElement; box.hidden = false; d.body.style.overflow = 'hidden';
      requestAnimationFrame(function () { box.classList.add('open'); });
      show(0); cancelAnimationFrame(raf); progress(); x.focus();
      d.querySelectorAll('video').forEach(function (o) { if (o !== v) o.pause(); });
    }
    function close() {
      box.classList.remove('open'); cancelAnimationFrame(raf);
      setTimeout(function () { box.hidden = true; v.pause(); v.removeAttribute('src'); v.load(); }, 500);
      d.body.style.overflow = ''; if (lastFocus) lastFocus.focus();
      var hv = d.querySelector('.hero-vid'); if (hv) { var p = hv.play(); if (p && p.catch) p.catch(function () {}); }
    }
    btn.addEventListener('click', open);
    x.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === v) next(); });
    d.addEventListener('keydown', function (e) { if (box.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') next(); if (e.key === 'Tab') { e.preventDefault(); x.focus(); } });
  })();

  /* ---------- Ambient sound: lapping water and the odd bird, made in the browser ---------- */
  (function () {
    var btns = [].slice.call(d.querySelectorAll('.sound')); if (!btns.length) return;
    var AC = w.AudioContext || w.webkitAudioContext; if (!AC) { btns.forEach(function (b) { b.hidden = true; }); return; }
    var ctx = null, master = null, on = false, birdTimer = 0;
    function build() {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      // water: brown noise through a low-pass filter, gently swelling
      var len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0), last = 0;
      for (var i = 0; i < len; i++) { var wn = Math.random() * 2 - 1; last = (last + .02 * wn) / 1.02; data[i] = last * 3.2; }
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      var swell = ctx.createGain(); swell.gain.value = .55;
      var lfo = ctx.createOscillator(); lfo.frequency.value = .12; var lfoG = ctx.createGain(); lfoG.gain.value = .25; lfo.connect(lfoG); lfoG.connect(swell.gain);
      src.connect(lp); lp.connect(swell); swell.connect(master); src.start(); lfo.start();
      // a soft low drone, like a distant santoor resonance
      [146.8, 220].forEach(function (f, k) { var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; var g = ctx.createGain(); g.gain.value = k ? .012 : .02; o.connect(g); g.connect(master); o.start(); });
    }
    function bird() {
      if (!on || !ctx) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), base = 2400 + Math.random() * 1400;
      o.type = 'sine'; o.frequency.setValueAtTime(base, t);
      for (var k = 0; k < 3; k++) { o.frequency.linearRampToValueAtTime(base * (1.25 - k * .08), t + .06 + k * .14); o.frequency.linearRampToValueAtTime(base, t + .12 + k * .14); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .03); g.gain.linearRampToValueAtTime(0, t + .5);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + .55);
      birdTimer = setTimeout(bird, 5000 + Math.random() * 9000);
    }
    function set(next) {
      on = next;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Turn ambient sound off' : 'Turn ambient sound on'); var t = b.querySelector('.sound-t'); if (t) t.textContent = on ? 'Sound on' : 'Sound off'; });
      try {
        if (on) { if (!ctx) build(); ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(.9, ctx.currentTime + 1.5); clearTimeout(birdTimer); birdTimer = setTimeout(bird, 2500); }
        else if (ctx) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + .8); clearTimeout(birdTimer); }
      } catch (e) {}
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(!on); }); });
    d.addEventListener('visibilitychange', function () { if (ctx && on) { if (d.hidden) ctx.suspend(); else ctx.resume(); } });
  })();

  /* ---------- Newsletter (demo: shows a thank-you, sends nothing) ---------- */
  (function () {
    var f = d.querySelector('.news-form'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.querySelector('[type=email]'), ok = f.querySelector('.consent input');
      if (!email.value || email.validity && !email.validity.valid) { email.focus(); email.style.borderBottomColor = '#B4532A'; return; }
      if (!ok.checked) { ok.focus(); ok.parentNode.style.color = '#B4532A'; return; }
      f.classList.add('sent'); f.querySelector('.news-ok').hidden = false;
    });
  })();
})();
