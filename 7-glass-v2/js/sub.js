/* 더브릿지 6번 시안 서브 스크립트 */
(function () {
  'use strict';
  var TB = window.TB, $ = TB.$, $$ = TB.$$, RM = TB.RM, d = document;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var mk = function (tag, attrs) { var e = d.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; };
  var header = $('#header');

  /* 점선 고리 그림 */
  $$('[data-orb]').forEach(function (svg) {
    svg.setAttribute('viewBox', '-100 -100 200 200');
    [40, 62, 84].forEach(function (r, i) { svg.appendChild(mk('circle', { cx: 0, cy: 0, r: r, fill: 'none', stroke: i % 2 ? '#3ecfa8' : '#0e9388', 'stroke-width': 1, 'stroke-dasharray': i % 2 ? '1 6' : '2 9', 'stroke-linecap': 'round', opacity: 0.8 })); });
    for (var i = 0; i < 18; i++) { var a = i / 18 * 6.2832, r = [40, 62, 84][i % 3]; svg.appendChild(mk('circle', { cx: (Math.cos(a) * r).toFixed(1), cy: (Math.sin(a) * r).toFixed(1), r: i % 4 ? 1.8 : 3.4, fill: i % 2 ? '#3ecfa8' : '#006359' })); }
  });

  /* 고정 탭: 헤더가 숨으면 위로 붙고, 보고 있는 섹션에 밑줄 */
  var tabs = $$('.stab a'), secs = tabs.map(function (a) { return $(a.getAttribute('href')); });
  function spy() {
    d.body.classList.toggle('is-headhide', header.classList.contains('is-hide'));
    var y = window.innerHeight * 0.4, cur = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < y) cur = i; });
    tabs.forEach(function (a, i) { a.classList.toggle('is-on', i === cur); });
  }
  function offset() { return window.innerWidth <= 1024 ? 100 : 150; }
  tabs.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (!secs[i]) return; e.preventDefault();
      TB.scrollTo(secs[i].getBoundingClientRect().top + window.scrollY - offset());
    });
  });
  window.addEventListener('scroll', spy, { passive: true }); spy();
  if (location.hash.length > 1) {
    var target = d.getElementById(location.hash.slice(1));
    if (target) setTimeout(function () { TB.scrollTo(target.getBoundingClientRect().top + window.scrollY - offset(), true); }, 150);
  }

  /* 그림 열림 */
  var revs = $$('.reveal');
  if (RM) revs.forEach(function (e) { e.classList.add('is-in'); });
  else {
    var rio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } }); }, { threshold: 0.2 });
    revs.forEach(function (e) { rio.observe(e); });
  }

  /* 숫자 올라가기 */
  $$('[data-count]').forEach(function (el, i) {
    var to = +el.dataset.count, from = +(el.dataset.from || 0);
    if (RM) { el.textContent = to; return; }
    el.textContent = from;
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return; o.disconnect();
      var t0 = performance.now() + i * 80, dur = 1600;
      (function tick(t) { var k = Math.max(0, Math.min(1, (t - t0) / dur)); k = 1 - Math.pow(1 - k, 2); el.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(tick); })(performance.now());
    }, { threshold: 0.6 }).observe(el);
  });

  /* 영상 위 번호 핀: 차례로 하나씩 켜짐 */
  (function () {
    var pins = $$('.ov__pin'); if (!pins.length) return;
    var v = $('.ov video');
    if (RM) { if (v) { v.removeAttribute('autoplay'); v.pause(); } return; }
    var cur = -1, hold = false, box = $('.ov');
    box.addEventListener('mouseenter', function () { hold = true; pins.forEach(function (p) { p.classList.remove('is-on'); }); });
    box.addEventListener('mouseleave', function () { hold = false; });
    setInterval(function () { if (hold) return; cur = (cur + 1) % pins.length; pins.forEach(function (p, n) { p.classList.toggle('is-on', n === cur); }); }, 2600);
  })();

  /* 절차 타임라인 */
  (function () {
    var list = $('.tl__list'); if (!list) return;
    var items = $$('.tl__item', list), fill = $('.tl__fill', list), big = $('#tlBig'), now = $('#tlNow'), cur = -1;
    function up() {
      var r = list.getBoundingClientRect(), mid = window.innerHeight * 0.5;
      var p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      if (fill) fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      var c = 0; items.forEach(function (it, i) { if (it.getBoundingClientRect().top < mid) c = i; });
      if (c !== cur) {
        cur = c;
        items.forEach(function (it, i) { it.classList.toggle('is-on', i === c); it.classList.toggle('is-past', i < c); });
        if (big) big.textContent = '0' + (c + 1);
        if (now) now.textContent = $('h3', items[c]).textContent;
      }
    }
    window.addEventListener('scroll', up, { passive: true }); window.addEventListener('resize', up); up();
  })();

  /* 옆으로 넘기는 카드: 끌기 + 버튼 */
  $$('.drag').forEach(function (box) {
    var tr = $('.drag__track', box), down = false, sx = 0, sl = 0;
    tr.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = tr.scrollLeft; tr.classList.add('is-drag'); });
    window.addEventListener('pointermove', function (e) { if (down) tr.scrollLeft = sl - (e.clientX - sx); });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; tr.classList.remove('is-drag'); });
    $$('[data-dir]', box).forEach(function (b) { b.addEventListener('click', function () { tr.scrollBy({ left: +b.dataset.dir * Math.min(495, tr.clientWidth * 0.85), behavior: RM ? 'auto' : 'smooth' }); }); });
  });

  /* 아코디언 */
  $$('.acc__item').forEach(function (it) {
    var b = $('.acc__btn', it);
    b.addEventListener('click', function () { var o = it.classList.toggle('is-open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  });

  /* 어두운 탭 */
  $$('.dtab').forEach(function (box) {
    var bs = $$('.dtab__tabs button', box), ps = $$('.dtab__panel', box), cur = 0, timer;
    function go(i) { cur = i; bs.forEach(function (b, n) { b.classList.toggle('is-on', n === i); b.setAttribute('aria-selected', n === i ? 'true' : 'false'); }); ps.forEach(function (p, n) { p.classList.toggle('is-on', n === i); }); }
    function auto() { clearInterval(timer); if (!RM) timer = setInterval(function () { go((cur + 1) % bs.length); }, 4200); }
    bs.forEach(function (b, n) { b.addEventListener('click', function () { go(n); auto(); }); });
    go(0); auto();
  });

  /* 절차 카드 자동 순환 */
  $$('.steps[data-cycle]').forEach(function (box) {
    var ss = $$('.step', box), cur = 0;
    function go(i) { cur = i; ss.forEach(function (s, n) { s.classList.toggle('is-on', n === i); }); }
    ss.forEach(function (s, n) { s.addEventListener('mouseenter', function () { go(n); }); });
    go(0);
    if (!RM) setInterval(function () { if (!box.matches(':hover')) go((cur + 1) % ss.length); }, 3000);
  });

  /* 문의 양식: 시안이므로 실제 전송은 하지 않음 */
  (function () {
    var f = $('#inqForm'); if (!f) return;
    var msg = $('#inqMsg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var need = ['company', 'name', 'tel', 'msg'].filter(function (n) { return !f.elements[n].value.trim(); });
      msg.className = 'inq__msg';
      if (need.length) { msg.textContent = '비어 있는 항목을 입력해 주세요.'; msg.classList.add('is-err'); f.elements[need[0]].focus(); return; }
      if (!f.elements.agree.checked) { msg.textContent = '개인정보 수집 · 이용 동의에 체크해 주세요.'; msg.classList.add('is-err'); return; }
      msg.textContent = '입력 확인이 끝났습니다. 실제 접수 기능은 홈페이지 제작 단계에서 연결됩니다.'; msg.classList.add('is-ok');
    });
  })();
})();
