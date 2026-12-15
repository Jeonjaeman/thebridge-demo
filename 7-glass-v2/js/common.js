/* 더브릿지 7번 시안 공통 스크립트 */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var RM = root.classList.contains('rm');
  var TB = window.TB = { $: $, $$: $$, RM: RM, lenis: null };

  /* ---------- 부드러운 스크롤 (Lenis) ---------- */
  if (!RM && typeof Lenis !== 'undefined' && window.matchMedia('(pointer:fine)').matches) {
    var lenis = TB.lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
  } else if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }
  TB.scrollTo = function (y, instant) {
    if (TB.lenis) TB.lenis.scrollTo(y, { immediate: !!instant });
    else window.scrollTo({ top: y, behavior: (RM || instant) ? 'auto' : 'smooth' });
  };

  /* ---------- 인트로: 입체 로고의 네 사람이 손을 잡고, 카메라가 물러나며 메인 장면이 열리는 영상.
     마지막 프레임이 메인 영상의 첫 프레임과 같아 그대로 이어진다 ---------- */
  var introDone = !root.classList.contains('has-intro'), introOver = introDone, readyFns = [], endFns = [];
  TB.introReady = function (fn) { if (introDone) fn(); else readyFns.push(fn); };   // 글이 나타나는 때
  TB.introEnd = function (fn) { if (introOver) fn(); else endFns.push(fn); };       // 메인 영상으로 넘어가는 때
  var ready = function () {
    if (introDone) return;
    introDone = true;
    readyFns.forEach(function (f) { f(); });
  };
  (function () {
    var v = $('#heroIntro'), scene = $('#heroScene');
    if (introOver) return;
    if (!v || !scene || !v.animate) { root.classList.remove('has-intro'); introDone = introOver = true; return; }
    if (TB.lenis) TB.lenis.stop();
    window.scrollTo(0, 0);
    var anims = [], timers = [], started = false, EV = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    var IO = 'cubic-bezier(.6,0,.2,1)';
    var cs = getComputedStyle(scene).transform, end = cs === 'none' ? 'matrix(1,0,0,1,0,0)' : cs, pos = getComputedStyle(v).objectPosition;
    // 시작: 로고가 화면 가운데. 끝: CSS 에 정한 장면 자리
    scene.style.transform = 'matrix(1,0,0,1,0,0)'; v.style.objectPosition = '50% 50%';
    v.muted = true;
    v.style.opacity = 0; v.poster = v.dataset.poster;
    // 첫 장면 그림이 준비되면 서서히 나타난다
    var shown = false, show = function () {
      if (shown) return; shown = true;
      v.style.opacity = ''; v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    };
    var im = new Image(); im.onload = show; im.src = v.dataset.poster;
    v.src = window.innerWidth <= 1024 ? v.dataset.srcM : v.dataset.src;
    v.preload = 'auto';
    var finish = function (fast) {
      if (introOver) return; introOver = true;
      timers.forEach(clearTimeout);
      EV.forEach(function (t) { window.removeEventListener(t, skip); });
      v.classList.add('is-leaving'); v.pause();
      root.classList.remove('has-intro', 'is-opening', 'is-covered');
      scene.style.transform = ''; v.style.objectPosition = '';
      if (!shown) v.style.opacity = 0;
      anims.forEach(function (a) { a.cancel(); });
      if (TB.lenis) TB.lenis.start();
      ready();
      endFns.forEach(function (f) { f(); });
      var bye = v.animate([{ opacity: shown ? 1 : 0 }, { opacity: 0 }], { duration: fast ? 220 : 450, easing: 'ease-in-out', fill: 'forwards' });
      bye.onfinish = function () { v.remove(); };
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    };
    // 기다리고 싶지 않은 사람은 스크롤, 터치, 키 입력으로 바로 넘긴다
    var skip = function () { finish(true); };
    EV.forEach(function (t) { window.addEventListener(t, skip, { passive: true }); });
    v.addEventListener('playing', function () {
      if (started || introOver) return; started = true;
      clearTimeout(timers[0]);
      show();
      var o = { duration: 2100, delay: 850, easing: IO, fill: 'both' };
      anims.push(scene.animate([{ transform: 'matrix(1,0,0,1,0,0)' }, { transform: end }], o));
      anims.push(v.animate([{ objectPosition: '50% 50%' }, { objectPosition: pos }], o));
      timers.push(setTimeout(function () { root.classList.add('is-opening', 'is-covered'); }, 2100));
      timers.push(setTimeout(ready, 2400));
      // 메인 영상은 로고 영상이 자리 잡은 뒤에 받는다. 같이 받으면 로고 영상 시작이 밀린다
      timers.push(setTimeout(function () { var hv = $('#heroVideo'); if (hv) { hv.preload = 'auto'; hv.load(); } }, 900));
      timers.push(setTimeout(finish, 6500));   // 중간에 끊겨도 갇히지 않게
    });
    v.addEventListener('ended', function () { finish(); });
    v.addEventListener('error', skip);
    timers.push(setTimeout(skip, 4500));       // 느린 회선이면 기다리지 않는다
    var go = function () { if (introOver) return; var p = v.play(); if (p && p.catch) p.catch(skip); };
    if (v.readyState >= 4) go(); else v.addEventListener('canplaythrough', go, { once: true });
    v.load();
  })();

  /* ---------- 헤더 ---------- */
  var header = $('#header'), lastY = 0;
  function onScroll() {
    var y = window.scrollY || 0;
    header.classList.toggle('is-scroll', y > 40);
    var hide = y > 400 && y > lastY + 4 && !d.body.classList.contains('is-drawer');
    if (hide) header.classList.add('is-hide');
    else if (y < lastY - 4 || y <= 400) header.classList.remove('is-hide');
    $('#toTop').classList.toggle('is-on', y > 500);
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('#burger'), drawer = $('#drawer');
  function setDrawer(on) {
    drawer.classList.toggle('is-open', on);
    drawer.setAttribute('aria-hidden', on ? 'false' : 'true');
    burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    burger.setAttribute('aria-label', on ? '메뉴 닫기' : '메뉴 열기');
    d.body.classList.toggle('is-drawer', on);
    d.body.classList.toggle('is-lock', on);
    if (TB.lenis) { if (on) TB.lenis.stop(); else TB.lenis.start(); }
    if (on) header.classList.add('is-scroll'); else onScroll();
  }
  burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
  $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1024) setDrawer(false); });

  /* ---------- 맨 위로 / 안내 ---------- */
  $('#toTop').addEventListener('click', function () { TB.scrollTo(0); });
  var toast = $('#toast'), toastT;
  TB.toast = function (msg) {
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2600);
  };
  $$('[data-login-soon]').forEach(function (b) {
    b.addEventListener('click', function () { setDrawer(false); TB.toast('파트너 업무 시스템은 준비 중입니다.'); });
  });

  /* ---------- 등장 (data-up) ---------- */
  var ups = $$('[data-up]');
  if (RM || !('IntersectionObserver' in window)) ups.forEach(function (e) { e.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); if (!e.target.hasAttribute('data-up-repeat')) io.unobserve(e.target); }
        else if (e.target.hasAttribute('data-up-repeat') && e.boundingClientRect.top > 0) e.target.classList.remove('is-in');
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    TB.introReady(function () { ups.forEach(function (e) { io.observe(e); }); });
  }

  /* ---------- 글자 단위 쪼개기 ---------- */
  TB.splitChars = function (el) {
    if (el.dataset.split) return $$('.ch', el);
    el.dataset.split = '1';
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var f = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { f.appendChild(d.createTextNode(' ')); return; }
            var word = d.createElement('span'); word.className = 'wd';
            w.split('').forEach(function (c) { var s = d.createElement('span'); s.className = 'ch'; s.textContent = c; word.appendChild(s); out.push(s); });
            f.appendChild(word);
          });
          node.replaceChild(f, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    return out;
  };

  /* ---------- 푸터 장식: 가는 선 다발이 다리처럼 휘어 천천히 비틀리며 흐른다 ---------- */
  (function () {
    var cv = $('#footLines');
    if (!cv) return;
    var ctx = cv.getContext('2d'), W, H, dpr, raf = 0, vis = false, grad = [], N, SEG = 56;
    function mix(a, b, k) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(','); }
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      N = W < 700 ? 24 : 38; grad = [];
      for (var i = 0; i < N; i++) { // 왼쪽은 글이 있으니 투명하게 시작한다
        var c = mix([62, 207, 168], [0, 99, 89], i / (N - 1)), a = i % 6 ? 0.42 : 0.8, g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(0.22, 'rgba(' + c + ',' + a * 0.25 + ')');
        g.addColorStop(0.6, 'rgba(' + c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c + ',' + a * 0.8 + ')');
        grad.push(g);
      }
    }
    function draw(s) { // s: 초
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < N; i++) {
        var v = i / (N - 1) * 2 - 1;
        ctx.beginPath();
        for (var k = 0; k <= SEG; k++) {
          var u = k / SEG;
          var mid = 0.9 - 0.44 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.02))             // 다리 모양의 큰 곡선
            + 0.045 * Math.sin(u * 4.2 - s * 0.34) + 0.02 * Math.sin(u * 8.5 + s * 0.23);
          var open = 0.235 * Math.cos(u * 4.6 - s * 0.26 + v * 0.55) * (0.45 + 0.55 * u);      // 벌어졌다 모이는 폭
          var y = (mid + open * v + 0.012 * Math.sin(u * 11 + i * 0.5 + s * 0.5)) * H;
          if (k) ctx.lineTo(u * W, y); else ctx.moveTo(0, y);
        }
        ctx.strokeStyle = grad[i]; ctx.lineWidth = i % 6 ? 0.8 : 1.2; ctx.stroke();
      }
    }
    function loop(t) { if (!vis) { raf = 0; return; } draw(t / 1000 + 4); raf = requestAnimationFrame(loop); }
    size(); draw(4);
    var again = function () { if (cv.clientWidth !== W || cv.clientHeight !== H) { size(); draw(performance.now() / 1000 + 4); } };
    if ('ResizeObserver' in window) new ResizeObserver(again).observe(cv); else window.addEventListener('resize', again);
    if (!RM && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
      vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop);
    }).observe(cv);
  })();

  window.addEventListener('load', function () { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); });
})();
