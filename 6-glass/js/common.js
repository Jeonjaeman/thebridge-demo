/* 더브릿지 6번 시안 공통 스크립트 */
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

  /* ---------- 인트로 ---------- */
  var introFns = [], introDone = !root.classList.contains('has-intro');
  TB.introReady = function (fn) { if (introDone) fn(); else introFns.push(fn); };
  (function () {
    var el = $('#intro');
    if (introDone || !el) { introDone = true; return; }
    if (TB.lenis) TB.lenis.stop();
    var finish = function () {
      if (introDone) return;
      introDone = true;
      root.classList.remove('has-intro');
      if (TB.lenis) TB.lenis.start();
      try { sessionStorage.setItem('tb6intro', '1'); } catch (e) {}
      introFns.forEach(function (f) { f(); });
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    };
    requestAnimationFrame(function () { el.classList.add('is-draw'); });
    setTimeout(function () { el.classList.add('is-fill'); }, 1250);
    setTimeout(function () { el.classList.add('is-split'); setTimeout(finish, 350); }, 1900);
    setTimeout(function () { el.style.display = 'none'; }, 3000);
  })();

  /* ---------- 헤더 ---------- */
  var header = $('#header'), lastY = 0;
  function onScroll() {
    var y = window.scrollY || 0;
    header.classList.toggle('is-scroll', y > 40);
    var hide = y > 400 && y > lastY + 4 && !d.body.classList.contains('is-drawer');
    if (hide) header.classList.add('is-hide');
    else if (y < lastY - 4 || y <= 400) header.classList.remove('is-hide');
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

  /* ---------- 푸터 점 장식 ---------- */
  (function () {
    var cv = $('#footDots');
    if (!cv) return;
    var ctx = cv.getContext('2d'), W, H, dpr, pts = [], t0 = 0, vis = false;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      pts = [];
      var n = Math.round(W / 9);
      for (var i = 0; i < n; i++) {
        var u = Math.random();
        pts.push({ x: W * (0.15 + 0.85 * Math.pow(u, 0.7)), y: H * (1 - Math.pow(Math.random(), 1.6) * (0.25 + u * 0.75)), r: 0.8 + Math.pow(Math.random(), 3) * 5, p: Math.random() * 6.28, s: 0.4 + Math.random() * 0.9, c: Math.random() < 0.25 ? '#006359' : '#3ecfa8' });
      }
    }
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      pts.forEach(function (p) {
        var k = RM ? 0.7 : 0.55 + 0.45 * Math.sin(t * 0.001 * p.s + p.p);
        ctx.globalAlpha = 0.25 + 0.75 * k; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y + (RM ? 0 : Math.sin(t * 0.0006 * p.s + p.p) * 6), p.r * (0.7 + 0.3 * k), 0, 6.2832); ctx.fill();
      });
    }
    function loop(t) { if (!vis) { t0 = 0; return; } draw(t); t0 = requestAnimationFrame(loop); }
    size(); draw(0);
    window.addEventListener('resize', function () { size(); draw(0); });
    if (!RM && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
      vis = es[0].isIntersecting; if (vis && !t0) t0 = requestAnimationFrame(loop);
    }).observe(cv);
  })();

  window.addEventListener('load', function () { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); });
})();
