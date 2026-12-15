/* 더브릿지 7번 시안 메인 스크립트 */
(function () {
  'use strict';
  var TB = window.TB, $ = TB.$, $$ = TB.$$, RM = TB.RM, d = document;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var mk = function (tag, attrs) { var e = d.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var mobile = function () { return window.innerWidth <= 1024; };

  /* ---------- 1. 비주얼 ---------- */
  (function () {
    var sec = $('.visual'), video = $('#heroVideo'), btn = $('#heroPause'), want = !RM;
    function play() { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    function paint() { btn.classList.toggle('is-paused', !want); btn.setAttribute('aria-label', want ? '배경 영상 멈추기' : '배경 영상 재생하기'); }
    btn.addEventListener('click', function () { want = !want; if (want) play(); else video.pause(); paint(); });
    TB.introReady(function () { sec.classList.add('is-ready'); });
    var over = false;
    TB.introEnd(function () { over = true; if (want) play(); });
    paint();
    // 화면 밖에서는 멈춰 둔다
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) video.pause(); else if (want && over) play();
    }).observe(sec);
  })();

  /* ---------- 2. 사업 영역: 유리 다리와 동의서 흐름 ----------
     한 번에 한 가지만 움직인다. 단계마다 번호가 켜지고, 걸러진 동의서가 떨어진 뒤,
     통과한 동의서가 다리를 건너 다음 번호를 켠다. 4번까지 가면 잠시 쉬고 1번부터 다시 시작한다 */
  (function () {
    var sec = $('#biz'), svg = $('#passSvg'), front = $('#passFront'), steps = $$('.pass__step', sec), isles = $$('.pass__isle img', sec);
    // 그림 안에서 다리가 닿는 자리(가로, 세로 비율): 들어오는 쪽, 나가는 쪽. 모바일은 위아래로 잇는다
    var IN = [null, [0.2, 0.56], [0.2, 0.58], [0.3, 0.55]], OUT = [[0.8, 0.54], [0.8, 0.46], [0.8, 0.5], null];
    var segs = [], vis = false, raf = 0, last = 0;
    function box(el) { // 움직임(transform)을 뺀 제자리
      var x = 0, y = 0, n = el, host = svg.parentNode;
      while (n && n !== host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    function build() {
      svg.textContent = ''; segs = [];
      var m = mobile(), W = m ? 20 : 38, b = isles.map(box);
      for (var i = 0; i < 3; i++) {
        var p = b[i], q = b[i + 1], x1, y1, x2, y2;
        if (m) { x1 = p.x + p.w * 0.5; y1 = p.y + p.h * 0.7; x2 = q.x + q.w * 0.5; y2 = q.y + q.h * 0.45; }
        else { x1 = p.x + p.w * OUT[i][0]; y1 = p.y + p.h * OUT[i][1]; x2 = q.x + q.w * IN[i + 1][0]; y2 = q.y + q.h * IN[i + 1][1]; }
        var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * W / 2, ny = dx / L * W / 2;
        var pt = function (a, s) { return (a ? x2 : x1) + nx * s + ',' + ((a ? y2 : y1) + ny * s); };
        var g = mk('g', { 'class': 'pass__bridge' });
        g.appendChild(mk('polygon', { points: [pt(0, 1), pt(1, 1), pt(1, -1), pt(0, -1)].join(' '), fill: '#bfe6da', opacity: 0.55 }));
        [1, -1].forEach(function (s) {
          var d = 'M' + pt(0, s) + 'L' + pt(1, s);
          g.appendChild(mk('path', { d: d, stroke: '#3ecfa8', 'stroke-width': 6, opacity: 0.28, fill: 'none' }));
          g.appendChild(mk('path', { d: d, stroke: '#6fe6c6', 'stroke-width': 2, fill: 'none' }));
        });
        svg.appendChild(g);
        segs.push({ x1: x1, y1: y1, dx: dx, dy: dy, L: L });
      }
    }
    function token(bad) {
      var g = mk('g', { 'class': 'pass__tok' });
      g.appendChild(mk('rect', { x: -11, y: -14, width: 22, height: 28, rx: 3, fill: '#fff', stroke: bad ? '#8b9693' : '#006359', 'stroke-width': 1.4 }));
      g.appendChild(mk('path', { d: 'M-6 -7H6M-6 -2H6', stroke: '#b9c9c6', 'stroke-width': 1.6, fill: 'none' }));
      g.appendChild(mk('path', { d: bad ? 'M-4 4L4 10M4 4L-4 10' : 'M-5 7L-1 10L6 3', stroke: bad ? '#5f6b68' : '#0e9388', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }));
      g.style.opacity = 0; front.appendChild(g);
      return { el: g };
    }
    // 한 단계의 시간표(초): 번호 켜짐 → 걸러진 동의서 낙하 → 통과한 동의서가 다리를 건넘
    var LIT = 0.45, OFF = 1.0, GO = 1.15, STAGE = LIT + OFF + GO, REST = 2.4, t = 0, now = -1, good, bad;
    function mark(n, out) { // n 번째까지 켜고, 지금 단계만 살짝 띄운다
      steps.forEach(function (e, i) {
        e.classList.toggle('is-lit', i <= n); e.classList.toggle('is-now', i === n); e.classList.toggle('is-out', i === n && out);
      });
    }
    function at(tok, x, y, r, o) { tok.el.style.opacity = o; tok.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + r.toFixed(1) + ') scale(' + (mobile() ? 1 : 1.3) + ')'); }
    function reset() { t = 0; now = -1; mark(-1); good.el.style.opacity = bad.el.style.opacity = 0; }
    function frame(dt) {
      t += dt;
      if (t >= STAGE * 3 + REST) reset();
      var n = Math.min(3, Math.floor(t / STAGE)), k = t - n * STAGE, g = segs[n], out = n < 3 && k > LIT && k < LIT + OFF, key = n * 2 + (out ? 1 : 0);
      if (key !== now) { now = key; mark(n, out); }
      if (out) {
        var b = (k - LIT) / OFF, u = 0.36 * Math.min(1, b / 0.4), f = Math.max(0, (b - 0.4) / 0.6);
        var m = mobile(); // 세로로 이어진 모바일에서는 옆으로 빠져야 다음 단계로 들어가는 것처럼 보이지 않는다
        at(bad, g.x1 + g.dx * u + (m ? -62 : 20) * f, g.y1 + g.dy * u - 8 + (m ? 34 : 120) * f * f, (m ? -50 : 55) * f, Math.min(1, b * 8) * (1 - f * f * f));
      } else bad.el.style.opacity = 0;
      if (n < 3 && k >= LIT + OFF) {
        var v = smooth((k - LIT - OFF) / GO);
        at(good, g.x1 + g.dx * v, g.y1 + g.dy * v - 8, 0, Math.min(1, v * 8, (1 - v) * 8));
      } else good.el.style.opacity = 0;
    }
    function loop(ms) {
      if (!vis) { raf = 0; last = 0; reset(); return; } // 다시 보일 때는 1번부터
      var dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms;
      frame(dt); raf = requestAnimationFrame(loop);
    }
    function start() { if (vis && shown && !raf) raf = requestAnimationFrame(loop); }
    var shown = false;
    build();
    if ('ResizeObserver' in window) new ResizeObserver(build).observe(svg.parentNode); else window.addEventListener('resize', build);
    if (RM) { sec.classList.add('is-in'); steps.forEach(function (e) { e.classList.add('is-lit'); }); return; }
    good = token(false); bad = token(true);
    TB.introReady(function () {
      new IntersectionObserver(function (es, o) {
        if (!es[0].isIntersecting) return;
        o.disconnect(); sec.classList.add('is-in');
        setTimeout(function () { shown = true; start(); }, 1700); // 판과 다리가 다 나타난 뒤에 시작
      }, { rootMargin: '0px 0px -25% 0px' }).observe($('#passList'));
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; start(); }).observe(svg.parentNode);
    });
  })();

  /* ---------- 3. 스크롤 프레임 ---------- */
  (function () {
    var sec = $('#scrub'), cv = $('#scrubCv');
    if (!sec || RM) return;
    var ctx = cv.getContext('2d'), N = +cv.dataset.count, src = cv.dataset.src, imgs = new Array(N), loaded = 0, started = false;
    var steps = $$('.scrub__step', sec), bar = $('#scrubBar'), noEl = $('#scrubNo'), curF = -1, curS = -1, W = 0, H = 0;
    function size() {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); curF = -1; update();
    }
    function draw(i) {
      var im = imgs[i];
      if (!im || !im.complete || !im.naturalWidth) { for (var k = i; k >= 0; k--) if (imgs[k] && imgs[k].complete && imgs[k].naturalWidth) { im = imgs[k]; break; } }
      if (!im || !im.naturalWidth) return;
      var cw = cv.width, ch = cv.height, s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      var w = im.naturalWidth * s, h = im.naturalHeight * s, oy = mobile() ? 0.3 : 0.5;
      ctx.drawImage(im, (cw - w) / 2, (ch - h) * oy, w, h);
      sec.classList.add('is-cv');
    }
    function update() {
      var r = sec.getBoundingClientRect(), total = r.height - window.innerHeight;
      var p = clamp(-r.top / total, 0, 1);
      var f = Math.round(p * (N - 1));
      if (f !== curF && started) { curF = f; draw(f); }
      var s = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
      if (s !== curS) {
        curS = s;
        steps.forEach(function (el, n) { el.classList.toggle('is-on', n === s); el.classList.toggle('is-past', n < s); });
        noEl.textContent = '0' + (s + 1) + ' / 0' + steps.length;
      }
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    function load() {
      if (started) return; started = true;
      for (var i = 0; i < N; i++) (function (i) {
        var im = new Image(); im.decoding = 'async';
        im.onload = function () { loaded++; if (i === 0 || loaded === N) { curF = -1; update(); } };
        im.src = src + ('00' + (i + 1)).slice(-3) + '.webp'; imgs[i] = im;
      })(i);
    }
    TB.introEnd(function () { // 로고 영상이 끝난 뒤에 받는다
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: '150% 0px' }).observe(sec);
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', size);
    size();
  })();

  /* ---------- 배경 원 (돌아가는 점선 고리) ---------- */
  (function () {
    var svg = $('#bgRing'); if (!svg) return;
    [150, 215, 280, 345].forEach(function (r, i) {
      svg.appendChild(mk('circle', { cx: 0, cy: 0, r: r, fill: 'none', stroke: i % 2 ? '#3ecfa8' : '#0e9388', 'stroke-width': i % 2 ? 1.2 : 0.8, 'stroke-dasharray': i % 2 ? '1 9' : '2 14', 'stroke-linecap': 'round', opacity: 0.5 - i * 0.07 }));
    });
    for (var i = 0; i < 28; i++) {
      var a = i / 28 * Math.PI * 2, r = [150, 215, 280, 345][i % 4];
      svg.appendChild(mk('circle', { cx: (Math.cos(a) * r).toFixed(1), cy: (Math.sin(a) * r).toFixed(1), r: i % 3 ? 2.2 : 4, fill: i % 2 ? '#3ecfa8' : '#006359', opacity: 0.55 }));
    }
  })();

  /* ---------- 4. 세 가지 기준 ---------- */
  (function () {
    var sec = $('#sol'), title = $('.sol__title', sec);
    TB.splitChars(title).forEach(function (c, n) { c.style.setProperty('--n', n); });
    // 카드 그림
    var ring = $('#figRing'), fan = $('#figFan'), grid = $('#figGrid'), i;
    for (i = 0; i < 36; i++) { var a = i / 36 * 6.2832; ring.appendChild(mk('circle', { cx: (80 + Math.cos(a) * 58).toFixed(1), cy: (80 + Math.sin(a) * 58).toFixed(1), r: (1.2 + (i % 9) * 0.45).toFixed(1), fill: i % 4 ? '#3ecfa8' : '#006359' })); }
    ring.appendChild(mk('circle', { cx: 80, cy: 80, r: 34, fill: 'none', stroke: '#006359', 'stroke-width': 1, 'stroke-dasharray': '2 6' }));
    for (i = 0; i < 19; i++) { var b = (-80 + i * (160 / 18)) * Math.PI / 180; var ln = mk('line', { x1: 80, y1: 130, x2: (80 + Math.sin(b) * 110).toFixed(1), y2: (130 - Math.cos(b) * 110).toFixed(1), stroke: i % 3 ? '#3ecfa8' : '#006359', 'stroke-width': 1.4, 'stroke-linecap': 'round' }); ln.style.animationDelay = (i * 0.12) + 's'; fan.appendChild(ln); }
    for (i = 0; i < 49; i++) { var gx = i % 7, gy = Math.floor(i / 7); var rc = mk('rect', { x: 26 + gx * 17, y: 26 + gy * 17, width: 7, height: 7, fill: (gx + gy) % 3 ? '#3ecfa8' : '#006359' }); rc.style.animationDelay = ((gx + gy) * 0.16) + 's'; grid.appendChild(rc); }
    if (RM) { title.classList.add('is-in'); sec.classList.add('is-in'); return; }
    TB.introReady(function () {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) title.classList.add('is-in'); });
      }, { threshold: 0.4 }).observe(title);
      new IntersectionObserver(function (es, o) {
        if (es[0].isIntersecting) { sec.classList.add('is-in'); o.disconnect(); }
      }, { rootMargin: '0px 0px -22% 0px' }).observe($('#solCards'));
    });
  })();

  /* ---------- 5. 목록 줄 긋기 + 흐르는 카드 ---------- */
  (function () {
    var list = $('#knowList');
    $$('.know__item', list).forEach(function (it, i) { it.style.setProperty('--i', i); });
    if (RM) list.classList.add('is-in');
    else new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) list.classList.add('is-in');
        else if (e.boundingClientRect.top > 0) list.classList.remove('is-in');
      });
    }, { rootMargin: '0px 0px -12% 0px' }).observe(list);
    var roll = $('#marqRoll'), first = $('.marq__list', roll);
    if (!RM) { var clone = first.cloneNode(true); clone.setAttribute('aria-hidden', 'true'); $$('a', clone).forEach(function (a) { a.tabIndex = -1; }); roll.appendChild(clone); }
  })();

  /* ---------- 어두운 전환 + 배경 원 사라짐 ---------- */
  (function () {
    var slide = $('#knowSlide'), bnr = $('#bnr'), know = $('#know'), pin = $('.bgpin'), faq = $('#faq'), dark = null;
    function update() {
      var H = window.innerHeight;
      var on = slide.getBoundingClientRect().top < H * 0.42 && bnr.getBoundingClientRect().top > H * 0.22;
      if (on !== dark) { dark = on; d.body.classList.toggle('is-dark', on); }
      var kt = know.getBoundingClientRect().top;
      pin.style.opacity = (1 - smooth((H * 1.1 - kt) / (H * 0.9))).toFixed(3);
      var fr = faq.getBoundingClientRect();
      if (fr.top < H * 0.55 && fr.bottom > H * 0.2) faq.classList.add('is-in');
      else if (fr.top > H) faq.classList.remove('is-in');
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    if (RM) faq.classList.add('is-in');
  })();

  /* ---------- 6. FAQ ---------- */
  $$('.faq__item').forEach(function (it, i) {
    it.style.setProperty('--i', i);
    var btn = $('.faq__btn', it);
    btn.addEventListener('click', function () {
      var open = !it.classList.contains('is-open');
      $$('.faq__item.is-open').forEach(function (o) { o.classList.remove('is-open'); $('.faq__btn', o).setAttribute('aria-expanded', 'false'); });
      if (open) { it.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* 점으로 그린 구와 다리 (three.js) */
  (function () {
    var box = $('#faqBg');
    if (!box) return;
    if (typeof THREE === 'undefined') { box.classList.add('is-fallback'); return; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { box.classList.add('is-fallback'); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    box.appendChild(renderer.domElement);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    cam.position.set(0, 0, 9);
    var world = new THREE.Group(); scene.add(world);
    var uni = { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } };
    var VS = 'attribute float aSize;attribute float aSeed;attribute float aKind;uniform float uTime;uniform float uPx;varying float vA;varying float vKind;' +
      'void main(){vKind=aKind;vec3 p=position;vec4 mv=modelViewMatrix*vec4(p,1.0);vec3 n=normalize(normalMatrix*normalize(position));' +
      'float rim=1.0-abs(n.z);float tw=0.6+0.4*sin(uTime*1.6+aSeed*40.0);' +
      'float front=smoothstep(-0.55,0.35,n.z);' +
      'vA=(aKind<0.5?(0.3+0.7*front)*(0.8+1.2*pow(rim,2.0)):(aKind<1.5?0.7*tw:1.0))*tw;' +
      'gl_PointSize=aSize*uPx*(7.0/-mv.z)*(aKind>1.5?1.0:(0.8+0.4*tw));gl_Position=projectionMatrix*mv;}';
    var FS = 'precision mediump float;varying float vA;varying float vKind;void main(){vec2 c=gl_PointCoord-0.5;float d=length(c);if(d>0.5)discard;' +
      'float a=smoothstep(0.5,0.12,d);vec3 col=vKind<0.5?mix(vec3(0.24,0.83,0.86),vec3(0.37,0.91,0.77),0.5):(vKind<1.5?vec3(0.56,0.91,0.82):vec3(0.85,1.0,0.96));gl_FragColor=vec4(col,a*vA);}';
    var pos = [], sz = [], seed = [], kind = [];
    var R = 2.6, N = window.innerWidth < 700 ? 2600 : 5200, i, y, r, th;
    for (i = 0; i < N; i++) { // 구 표면: 위도 띠 형태로 정렬된 점
      y = 1 - (i / (N - 1)) * 2; r = Math.sqrt(1 - y * y); th = i * 2.399963;
      pos.push(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R); sz.push(2.6 + Math.random() * 2.0); seed.push(Math.random()); kind.push(0);
    }
    for (i = 0; i < 900; i++) { // 바깥 껍질
      y = Math.random() * 2 - 1; r = Math.sqrt(1 - y * y); th = Math.random() * 6.2832; var R2 = R * (1.16 + Math.random() * 0.22);
      pos.push(Math.cos(th) * r * R2, y * R2, Math.sin(th) * r * R2); sz.push(1.6 + Math.random() * 2.2); seed.push(Math.random()); kind.push(1);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
    var mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    world.add(new THREE.Points(geo, mat));

    // 다리: 구 위 두 지점을 잇는 호와 그 위를 흐르는 빛
    function onSphere(lat, lon, rr) { var a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)).multiplyScalar(rr); }
    var pairs = [[20, -60, 35, 10], [35, 10, 5, 70], [-15, -20, 20, -60], [5, 70, -25, 130], [-25, 130, 30, 170], [30, 170, 50, -120], [50, -120, 20, -60], [-15, -20, -40, 60], [-40, 60, 5, 70], [-35, -110, -15, -20]];
    var arcs = [], apos = [], asize = [], aseed = [], akind = [];
    pairs.forEach(function (p) {
      var a = onSphere(p[0], p[1], R), b = onSphere(p[2], p[3], R), mid = a.clone().add(b).multiplyScalar(0.5);
      mid.setLength(R * (1.12 + a.distanceTo(b) * 0.14));
      var curve = new THREE.QuadraticBezierCurve3(a, mid, b), n = 46;
      curve.getPoints(n).forEach(function (v) { apos.push(v.x, v.y, v.z); asize.push(2.4); aseed.push(Math.random()); akind.push(1); });
      arcs.push({ curve: curve, off: Math.random(), sp: 0.12 + Math.random() * 0.1 });
      [a, b].forEach(function (v) { apos.push(v.x, v.y, v.z); asize.push(9); aseed.push(Math.random()); akind.push(2); });
    });
    var ageo = new THREE.BufferGeometry();
    ageo.setAttribute('position', new THREE.Float32BufferAttribute(apos, 3));
    ageo.setAttribute('aSize', new THREE.Float32BufferAttribute(asize, 1));
    ageo.setAttribute('aSeed', new THREE.Float32BufferAttribute(aseed, 1));
    ageo.setAttribute('aKind', new THREE.Float32BufferAttribute(akind, 1));
    world.add(new THREE.Points(ageo, mat));
    var ppos = new Float32Array(arcs.length * 3), pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
    pgeo.setAttribute('aSize', new THREE.Float32BufferAttribute(arcs.map(function () { return 13; }), 1));
    pgeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(arcs.map(function () { return 0.5; }), 1));
    pgeo.setAttribute('aKind', new THREE.Float32BufferAttribute(arcs.map(function () { return 2; }), 1));
    world.add(new THREE.Points(pgeo, mat));
    // 가장자리 빛
    var glow = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 48, 48), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position*1.12,1.0);}',
      fragmentShader: 'precision mediump float;varying vec3 vN;void main(){float f=pow(0.72-dot(vN,vec3(0.0,0.0,-1.0)),3.0);gl_FragColor=vec4(0.25,0.83,0.86,1.0)*clamp(f,0.0,1.0)*0.55;}'
    }));
    scene.add(glow);
    world.rotation.z = -10 * Math.PI / 180;

    var mx = 0, my = 0, tx = 0, ty = 0, vis = false, raf = 0, t0 = performance.now(), tmp = new THREE.Vector3();
    function size() {
      var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      var m = w < 700;
      cam.position.z = m ? 11.5 : 9; world.position.y = glow.position.y = m ? -1.6 : -1.9;
      cam.updateProjectionMatrix(); render(performance.now());
    }
    function render(t) {
      var s = (t - t0) / 1000;
      uni.uTime.value = s;
      tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
      world.rotation.y = s * (20 * Math.PI / 180) * (RM ? 0 : 1) + tx * 0.35;
      world.rotation.x = 0.28 + ty * 0.18;
      arcs.forEach(function (a, i) { a.curve.getPoint((a.off + s * a.sp) % 1, tmp); ppos[i * 3] = tmp.x; ppos[i * 3 + 1] = tmp.y; ppos[i * 3 + 2] = tmp.z; });
      pgeo.attributes.position.needsUpdate = true;
      renderer.render(scene, cam);
    }
    function loop(t) { if (!vis) { raf = 0; return; } render(t); raf = requestAnimationFrame(loop); }
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1; }, { passive: true });
    size();
    if (RM) return;
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '20% 0px' }).observe(box);
  })();

  /* ---------- 7. 배너 ---------- */
  (function () {
    var bnr = $('#bnr');
    if (RM) { bnr.classList.add('is-in'); return; }
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { bnr.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.3 }).observe(bnr);
  })();
})();
