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

  /* ---------- 인트로: 메인 그림 속 손잡은 네 사람 위에서 로고가 만들어지고,
     로고는 헤더로 올라가며 카메라가 물러나 전체 장면이 열린다 ---------- */
  var introFns = [], introDone = !root.classList.contains('has-intro');
  TB.introReady = function (fn) { if (introDone) fn(); else introFns.push(fn); };
  var ready = function () {
    if (introDone) return;
    introDone = true;
    introFns.forEach(function (f) { f(); });
  };
  (function () {
    var el = $('#intro'), logo = $('#introLogo'), scene = $('#heroScene'), soft = $('#heroSoft'), video = $('#heroVideo'), mark = $('.header .logo__mark');
    if (introDone) return;
    if (!el || !scene || !logo.animate) { root.classList.remove('has-intro'); introDone = true; return; }
    if (TB.lenis) TB.lenis.stop();
    window.scrollTo(0, 0);
    var anims = [], timers = [], ended = false;
    var W = window.innerWidth, H = window.innerHeight, b = { w: scene.offsetWidth, h: scene.offsetHeight };
    // 영상 안에서 네 사람이 선 자리(비율)를 화면 좌표로 바꾼다
    var VW = 1920, VH = 1074, GU = 0.72, GV = 0.635, SPAN = 0.15;
    var k = Math.max(b.w / VW, b.h / VH), op = getComputedStyle(video).objectPosition.split(' ').map(parseFloat);
    var gx = (b.w - VW * k) * op[0] / 100 + GU * VW * k, gy = (b.h - VH * k) * op[1] / 100 + GV * VH * k;
    // 확대해도 장면 좌우 끝이 드러나지 않는 배율
    var S = Math.max(1.6, Math.min(W * 0.62, 400) / (SPAN * VW * k), W / 2 / Math.max(60, b.w - gx), W / 2 / Math.max(60, gx));
    var end = getComputedStyle(scene).transform; if (end === 'none') end = 'matrix(1,0,0,1,0,0)';
    var start = 'matrix(' + [S, 0, 0, S, W / 2 - gx * S, H * 0.5 - gy * S].join(',') + ')';
    var lw = SPAN * VW * k * S, lh = lw * 482 / 1278;
    logo.style.width = lw + 'px'; logo.style.left = (W - lw) / 2 + 'px'; logo.style.top = (H - lh) / 2 + 'px';
    var run = function (n, kf, o) { o.fill = 'both'; var a = n.animate(kf, o); anims.push(a); return a; };
    var IO = 'cubic-bezier(.72,0,.16,1)', OUT = 'cubic-bezier(.2,.7,.2,1)';
    var T = 1250;
    $$('g', logo).forEach(function (g, i) {
      run(g, [{ opacity: 0, transform: 'translateY(90px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 120 + i * 130, easing: OUT });
    });
    run(scene, [{ transform: start }, { transform: end }], { duration: 1700, delay: T, easing: IO });
    run(soft, [{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: T + 60, easing: 'ease-in-out' });
    var m = mark.getBoundingClientRect(), s = m.width / lw;
    run(logo, [{ transform: 'none' }, { transform: 'translate(' + (m.left - (W - lw) / 2) + 'px,' + (m.top + (m.height - lh * s) / 2 - (H - lh) / 2) + 'px) scale(' + s + ')' }], { duration: 1050, delay: T, easing: IO });
    var finish = function () {
      if (ended) return; ended = true;
      timers.forEach(clearTimeout);
      root.classList.remove('has-intro', 'is-opening');
      el.style.display = 'none';
      if (TB.lenis) TB.lenis.start();
      try { sessionStorage.setItem('tb7intro', '1'); } catch (e) {}
      ready();
      ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (t) { window.removeEventListener(t, skip); });
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    };
    // 기다리고 싶지 않은 사람은 스크롤, 터치, 키 입력으로 바로 넘긴다
    var skip = function () { anims.forEach(function (a) { try { a.finish(); } catch (e) {} }); finish(); };
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (t) { window.addEventListener(t, skip, { passive: true }); });
    timers.push(setTimeout(function () { root.classList.add('is-opening'); }, T + 500));
    timers.push(setTimeout(ready, T + 950));
    anims[anims.length - 1].onfinish = finish;
    timers.push(setTimeout(finish, T + 2200));
    // 끝난 뒤에는 CSS 값만 남긴다(창 크기를 바꿔도 어긋나지 않게)
    anims[4].onfinish = function () { anims.forEach(function (a) { a.cancel(); }); soft.style.display = 'none'; };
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
