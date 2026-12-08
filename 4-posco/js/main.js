/* THE BRIDGE 메인 시안 4 : 라이브러리 없이 동작 */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- 헤더: 스크롤 상태, 현재 메뉴 표시 ---------- */
  var hdr = $('#hdr');
  function onScroll() {
    hdr.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var spyLinks = $$('.gnb a[data-spy]');
  var sections = spyLinks.map(function (a) { return doc.getElementById(a.getAttribute('data-spy')); });
  function spy() {
    var line = window.scrollY + window.innerHeight * 0.4;
    var cur = 0;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= line) cur = i; });
    spyLinks.forEach(function (a, i) { a.classList.toggle('is-on', i === cur); });
  }
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  spy();

  /* ---------- 전체 메뉴 ---------- */
  var burger = $('#burger');
  var allmenu = $('#allmenu');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? '전체 메뉴 닫기' : '전체 메뉴 열기');
    allmenu.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  burger.addEventListener('click', function () { setMenu(!body.classList.contains('menu-open')); });
  $$('a', allmenu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* 모양만 있는 버튼(파트너 로그인) */
  $$('[data-noop]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); });
  });

  /* ---------- HOME: 페이드 슬라이더 ---------- */
  (function () {
    var spot = $('.spot');
    if (!spot) return;
    var items = $$('.spot-item', spot);
    var cEl = $('.spot-count .c', spot);
    var DUR = 6000;
    var cur = 0;
    var timer = null;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    function show(n) {
      cur = (n + items.length) % items.length;
      items.forEach(function (it, i) { it.classList.toggle('is-active', i === cur); });
      if (cEl) cEl.textContent = pad(cur + 1);
      restart();
    }
    function restart() {
      clearTimeout(timer);
      spot.classList.remove('is-run');
      if (reduce) return;
      void spot.offsetWidth; // 진행 막대 애니메이션 다시 시작
      spot.style.setProperty('--dur', DUR + 'ms');
      spot.classList.add('is-run');
      timer = setTimeout(function () { show(cur + 1); }, DUR);
    }
    $('.spot-nav.prev', spot).addEventListener('click', function () { show(cur - 1); });
    $('.spot-nav.next', spot).addEventListener('click', function () { show(cur + 1); });

    // 손가락으로 넘기기
    var sx = null;
    spot.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    spot.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { clearTimeout(timer); spot.classList.remove('is-run'); }
      else restart();
    });
    restart();
  })();

  /* ---------- 등장 효과 (한 번만) ---------- */
  (function () {
    var groups = $$('[data-reveal-group]');
    var solos = $$('[data-reveal-solo]');
    var scales = $$('.scale-in');
    groups.forEach(function (g) {
      $$('[data-reveal]', g).forEach(function (el, i) { el.style.setProperty('--i', i); });
    });
    if (!('IntersectionObserver' in window) || reduce) {
      groups.concat(solos, scales).forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    function watch(list, hook) {
      // hook: 화면 위에서부터의 비율 위치에 요소 상단이 닿으면 실행
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -' + Math.round((1 - hook) * 100) + '% 0px', threshold: 0 });
      list.forEach(function (el) { io.observe(el); });
    }
    watch(groups, 0.8);
    watch(solos, 0.78);
    watch(scales, 0.9);
  })();

  /* ---------- PROCESS: 탭 연동 캐러셀 ---------- */
  (function () {
    var proc = $('.proc');
    if (!proc) return;
    var track = $('.track', proc);
    var items = $$('.item', proc);
    var tabs = $$('.tab button', proc);
    var cur = 0;
    var timer = null;
    var hover = false;
    var inView = false;
    var GAP = 4500;

    function place() {
      // 단계마다 margin-top이 바뀌어도 가로 위치는 같으므로 offsetLeft로 계산
      track.style.transform = 'translate3d(' + (-items[cur].offsetLeft) + 'px,0,0)';
    }
    function go(n) {
      cur = (n + items.length) % items.length;
      proc.setAttribute('data-active', cur);
      items.forEach(function (it, i) { it.classList.toggle('is-active', i === cur); });
      tabs.forEach(function (t, i) {
        t.classList.toggle('is-active', i === cur);
        t.setAttribute('aria-selected', i === cur ? 'true' : 'false');
      });
      place();
    }
    function stop() { clearInterval(timer); timer = null; }
    function play() {
      stop();
      if (reduce || hover || !inView) return;
      timer = setInterval(function () { go(cur + 1); }, GAP);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i); play(); });
    });
    $$('.btn-more', proc).forEach(function (b) {
      b.addEventListener('click', function () { go(cur + 1); play(); });
    });
    items.forEach(function (it, i) {
      it.addEventListener('click', function (e) {
        if (i !== cur && !e.target.closest('.btn-more')) { go(i); play(); }
      });
    });
    proc.addEventListener('mouseenter', function () { hover = true; stop(); });
    proc.addEventListener('mouseleave', function () { hover = false; play(); });
    proc.addEventListener('focusin', function () { hover = true; stop(); });
    proc.addEventListener('focusout', function () { hover = false; play(); });

    var sx = null, sy = null;
    track.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; stop(); }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
      sx = null;
      play();
    }, { passive: true });

    window.addEventListener('resize', place);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        play();
      }, { threshold: 0.3 }).observe(proc);
    }
    go(0);
  })();
})();
