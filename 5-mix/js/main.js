/* THE BRIDGE 메인 데모 1 */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion=1/.test(location.search);
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- 1. 스크롤 등장 (fade in up) ---------- */
  var rises = $$('[data-rise]');
  if (reduce || !('IntersectionObserver' in window)) {
    rises.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
        $$('.roll', e.target).forEach(roll);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    rises.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 2. 숫자 롤링 (예시 수치 자리) ---------- */
  function roll(el) {
    if (el.dataset.done || reduce) return;
    el.dataset.done = '1';
    var target = el.dataset.roll || el.textContent;
    var start = performance.now();
    var dur = 1100;
    (function tick(now) {
      var t = clamp((now - start) / dur, 0, 1);
      var out = '';
      for (var i = 0; i < target.length; i++) {
        var settle = (i + 1) / target.length * 0.85;
        out += t >= settle ? target[i] : String(Math.floor(Math.random() * 10));
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(tick); else el.textContent = target;
    })(start);
  }

  /* ---------- 3. 상단 안내 띠 (3개 문장 세로 넘김) ---------- */
  (function () {
    var items = $$('.strip__item');
    var now = $('#stripNow');
    if (items.length < 2 || reduce) return;
    var i = 0;
    setInterval(function () {
      var cur = items[i];
      i = (i + 1) % items.length;
      var next = items[i];
      cur.classList.remove('is-on');
      cur.classList.add('is-out');
      next.classList.remove('is-out');
      next.classList.add('is-on');
      now.textContent = String(i + 1);
      setTimeout(function () { cur.classList.remove('is-out'); }, 700);
    }, 4200);
  })();

  /* ---------- 4. 헤더: 띠 접기 + 현재 메뉴 표시 ---------- */
  var top = $('#top');
  var links = $$('#gnb a');
  var targets = links.map(function (a) { return $(a.getAttribute('href')); });
  function onScrollHeader(y) {
    top.classList.toggle('is-solid', y > 40);
    var probe = y + window.innerHeight * 0.38;
    var idx = 0;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top + y <= probe) idx = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-current', i === idx); });
  }

  /* ---------- 5. 모바일 메뉴 ---------- */
  var burger = $('#burger');
  var drawer = $('#drawer');
  function setDrawer(open) {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
  $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1180) setDrawer(false); });

  /* ---------- 6. 히어로: 마우스 따라 겹이 다르게 움직이는 입체감 ---------- */
  (function () {
    var box = $('#heroVisual');
    var hero = $('#home');
    if (!box || reduce || !finePointer) return;
    var layers = $$('[data-depth]', box).map(function (el) { return { el: el, d: parseFloat(el.dataset.depth) }; });
    var device = $('.device', box);
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
    function loop() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      layers.forEach(function (l) {
        l.el.style.setProperty('--tx', (-cx * l.d).toFixed(2) + 'px');
        l.el.style.setProperty('--ty', (-cy * l.d).toFixed(2) + 'px');
      });
      device.style.setProperty('--ry', (cx * 9).toFixed(2) + 'deg');
      device.style.setProperty('--rx', (-cy * 7).toFixed(2) + 'deg');
      raf = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(loop) : 0;
    }
  })();

  /* ---------- 7. 업무 시스템 탭 ---------- */
  (function () {
    var tabs = $$('#sysTabs button');
    var panel = $('#sysPanel');
    var note = $('.sys__note');
    if (!tabs.length) return;
    var T = function (c, t) { return '<span class="tag tag--' + c + '">' + t + '</span>'; };
    var wave = function () {
      var h = [6, 12, 16, 9, 14, 7, 11, 15, 8, 5], s = '<span class="wave">';
      h.forEach(function (v) { s += '<i style="--h:' + v + 'px"></i>'; });
      return s + '</span>';
    };
    var table = function (heads, rows) {
      var s = '<table><thead><tr>';
      heads.forEach(function (h) { s += '<th' + (h[1] ? ' class="m-hide"' : '') + '>' + h[0] + '</th>'; });
      s += '</tr></thead><tbody>';
      rows.forEach(function (r) {
        s += '<tr>';
        r.forEach(function (c, i) { s += '<td' + (heads[i][1] ? ' class="m-hide"' : '') + '>' + c + '</td>'; });
        s += '</tr>';
      });
      return s + '</tbody></table>';
    };
    var data = {
      account: {
        title: '거래처별 계정과 권한 분리',
        desc: '거래처마다 별도 계정을 발급하고, 담당자 역할에 따라 볼 수 있는 범위를 나눕니다.',
        points: ['거래처별 전용 계정', '관리자 · 담당자 권한 분리', '배정된 데이터만 열람'],
        html: function () {
          return '<div class="pn__top"><b>계정 관리</b><span class="pn__btn">계정 추가</span></div>' + table(
            [['거래처'], ['계정'], ['권한'], ['상태'], ['최근 접속', 1]],
            [['A 거래처', 'partner_a01', T('b', '관리자'), T('g', '사용 중'), '00.00 00:00'],
             ['A 거래처', 'partner_a02', T('x', '담당자'), T('g', '사용 중'), '00.00 00:00'],
             ['B 거래처', 'partner_b01', T('b', '관리자'), T('g', '사용 중'), '00.00 00:00'],
             ['C 거래처', 'partner_c01', T('x', '담당자'), T('y', '승인 대기'), '00.00 00:00'],
             ['D 거래처', 'partner_d01', T('x', '담당자'), T('x', '중지'), '00.00 00:00']]);
        }
      },
      excel: {
        title: '엑셀 DB 업로드와 다운로드',
        desc: '검수를 마친 데이터를 엑셀로 올리고, 협력사는 배정받은 범위만 내려받습니다.',
        points: ['엑셀 일괄 업로드', '거래처별 배정', '시스템 안에서만 다운로드'],
        html: function () {
          return '<div class="pn__top"><b>DB 관리</b><span><span class="pn__btn pn__btn--line">엑셀 다운로드</span> <span class="pn__btn">엑셀 업로드</span></span></div>' +
            '<div class="drop"><b>XLSX</b><span>검수 완료 파일을 이곳에 올리면 거래처별로 배정됩니다.</span></div>' + table(
            [['이름'], ['연락처'], ['행사', 1], ['2차 확인'], ['배정']],
            [['김**', '010-****-0000', '입주박람회', T('g', '완료'), 'A 거래처'],
             ['이**', '010-****-0000', '입주박람회', T('g', '완료'), 'B 거래처'],
             ['박**', '010-****-0000', '오프라인 행사', T('y', '확인 중'), '대기'],
             ['최**', '010-****-0000', '입주박람회', T('g', '완료'), 'A 거래처']]);
        }
      },
      record: {
        title: '2차 확인 녹취 파일 관리',
        desc: '전화 확인 통화를 녹취로 남기고, 해당 데이터와 연결해 보관합니다.',
        points: ['데이터별 녹취 연결', '권한자만 재생', '보유기간에 맞춰 함께 파기'],
        html: function () {
          return '<div class="pn__top"><b>녹취 파일</b><span class="pn__btn pn__btn--line">기간 검색</span></div>' + table(
            [['대상'], ['녹취'], ['길이', 1], ['확인 결과'], ['보관 기한', 1]],
            [['김**', wave(), '00:00', T('g', '동의 확인'), '0000.00.00'],
             ['이**', wave(), '00:00', T('g', '동의 확인'), '0000.00.00'],
             ['박**', wave(), '00:00', T('y', '재통화 예정'), '0000.00.00'],
             ['최**', wave(), '00:00', T('g', '동의 확인'), '0000.00.00'],
             ['정**', wave(), '00:00', T('x', '철회'), '0000.00.00']]);
        }
      },
      log: {
        title: '다운로드 이력 기록',
        desc: '누가, 언제, 어떤 파일을 내려받았는지 빠짐없이 남깁니다.',
        points: ['계정 · 시간 · 파일 기록', '건수 확인', '이력 조회와 점검'],
        html: function () {
          return '<div class="pn__top"><b>다운로드 이력</b><span class="pn__btn pn__btn--line">이력 내보내기</span></div>' + table(
            [['일시'], ['계정'], ['파일', 1], ['건수'], ['구분']],
            [['00.00 00:00', 'partner_a01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_b01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_a02', '녹취_0000.mp3', '0건', T('g', '녹취')],
             ['00.00 00:00', 'partner_c01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_a01', '녹취_0000.mp3', '0건', T('g', '녹취')]]);
        }
      },
      retain: {
        title: '보유기간과 파기 관리',
        desc: '동의받은 보유기간을 데이터마다 기록하고, 기간이 지나면 파기합니다.',
        points: ['데이터별 보유기간', '만료 예정 알림', '파기 기록 보관'],
        html: function () {
          var m = function (w) { return '<span class="meter"><i style="--w:' + w + '%"></i></span>'; };
          return '<div class="pn__top"><b>보유기간 · 파기</b><span class="pn__btn">파기 실행</span></div>' + table(
            [['묶음'], ['보유기간'], ['경과'], ['상태'], ['파기 예정일', 1]],
            [['0000년 0차 행사', '00개월', m(100), T('x', '파기 완료'), '0000.00.00'],
             ['0000년 0차 행사', '00개월', m(92), T('y', '만료 임박'), '0000.00.00'],
             ['0000년 0차 행사', '00개월', m(58), T('g', '보유 중'), '0000.00.00'],
             ['0000년 0차 행사', '00개월', m(31), T('g', '보유 중'), '0000.00.00'],
             ['0000년 0차 행사', '00개월', m(12), T('g', '보유 중'), '0000.00.00']]);
        }
      }
    };
    function show(key, first) {
      var d = data[key];
      if (!d) return;
      tabs.forEach(function (b) {
        var on = b.dataset.tab === key;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
      });
      $$('.win__side b').forEach(function (b) { b.classList.toggle('is-on', b.dataset.side === key); });
      $('#sysTitle').textContent = d.title;
      $('#sysDesc').textContent = d.desc;
      $('#sysPoints').innerHTML = d.points.map(function (p) { return '<li>' + p + '</li>'; }).join('');
      panel.innerHTML = '<div class="pn">' + d.html() + '</div>';
      if (!first) {
        note.classList.remove('is-swap');
        void note.offsetWidth;
        note.classList.add('is-swap');
      }
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.tab); }); });
    show('account', true);
  })();

  /* ---------- 8. 띠 슬라이더 (진행 막대 · 이전 · 다음 · 멈춤) ---------- */
  (function () {
    var band = $('#band');
    if (!band) return;
    var slides = $$('.band__slide', band);
    var copy = $('#bandCopy');
    var bar = $('#bandBar');
    var pauseBtn = $('#bandPause');
    var texts = [
      ['현장에서 직접 받습니다', '입주박람회 · 오프라인 행사 운영'],
      ['한 장씩 확인합니다', '동의서 검수'],
      ['전화로 다시 여쭙니다', '2차 확인과 녹취 보관']
    ];
    var i = 0, DUR = 5600, elapsed = 0, last = 0, paused = reduce, visible = false;
    function go(n) {
      slides[i].classList.remove('is-on');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-on');
      copy.innerHTML = '<h2>' + texts[i][0] + '</h2><p>' + texts[i][1] + '</p>';
      copy.classList.remove('is-swap');
      void copy.offsetWidth;
      copy.classList.add('is-swap');
      elapsed = 0;
      bar.style.transform = 'scaleX(0)';
    }
    function frame(now) {
      if (!last) last = now;
      var dt = now - last; last = now;
      if (!paused && visible) {
        elapsed += dt;
        bar.style.transform = 'scaleX(' + clamp(elapsed / DUR, 0, 1).toFixed(4) + ')';
        if (elapsed >= DUR) go(i + 1);
      }
      requestAnimationFrame(frame);
    }
    $('#bandPrev').addEventListener('click', function () { go(i - 1); });
    $('#bandNext').addEventListener('click', function () { go(i + 1); });
    function setPaused(p) {
      paused = p;
      pauseBtn.classList.toggle('is-paused', p);
      pauseBtn.setAttribute('aria-label', p ? '자동 넘김 시작' : '자동 넘김 멈춤');
    }
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    setPaused(paused);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; last = 0; }, { threshold: 0.2 }).observe(band);
    } else { visible = true; }
    requestAnimationFrame(frame);
  })();

  /* ---------- 9. PROCESS: 스크롤에 맞춰 차오르는 진행선 ---------- */
  var rail = $('#rail');
  var railFill = $('#railFill');
  var railDots = rail ? $$('span', rail) : [];
  var steps = $$('#steps .step');
  var stepsBox = $('#steps');
  var marks = [0.06, 0.315, 0.57, 0.825];
  function onScrollRail() {
    if (!stepsBox) return;
    var r = stepsBox.getBoundingClientRect();
    var vh = window.innerHeight;
    var p;
    if (reduce) { p = 1; }
    else if (rail && rail.offsetParent) { p = clamp((vh * 0.74 - r.top) / (vh * 0.46), 0, 1); }
    else { p = -1; }
    if (p >= 0) {
      railFill.style.setProperty('--p', p.toFixed(4));
      marks.forEach(function (m, i) {
        var on = p >= m + 0.02;
        railDots[i].classList.toggle('is-on', on);
        steps[i].classList.toggle('is-live', on);
      });
    } else {
      /* 좁은 화면: 카드가 화면 가운데를 지날 때 강조 */
      steps.forEach(function (s) {
        var b = s.getBoundingClientRect();
        s.classList.toggle('is-live', b.top < vh * 0.62);
      });
    }
  }

  /* ---------- 10. PARTNERSHIP 배경 면이 스크롤에 따라 어긋나게 이동 ---------- */
  var partner = $('#partnership');
  var shapes = $$('.pshape');
  function onScrollPartner() {
    if (reduce || !partner) return;
    var r = partner.getBoundingClientRect();
    var vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    var t = clamp((vh - r.top) / (vh + r.height), 0, 1) - 0.5;
    var k = [70, -50, 90];
    shapes.forEach(function (s, i) { s.style.transform = 'translate3d(' + (t * k[i]).toFixed(1) + 'px,' + (t * -k[i] * 0.4).toFixed(1) + 'px,0)'; });
  }

  /* 스크롤 처리 묶음 */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      onScrollHeader(y);
      onScrollRail();
      onScrollPartner();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 11. SECURITY 배경 영상: 가까워지면 불러와 재생, 없으면 선 그림만 ---------- */
  (function () {
    var v = $('#secVideo');
    var sec = $('#security');
    if (!v || reduce || !('IntersectionObserver' in window)) { if (v && reduce) v.removeAttribute('src'); return; }
    var src = v.getAttribute('src');
    v.removeAttribute('src');
    var loaded = false;
    v.addEventListener('canplay', function () { v.classList.add('is-ready'); });
    v.addEventListener('error', function () { v.remove(); });
    new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting;
      if (on && !loaded) {
        loaded = true;
        /* 파일이 아직 없을 때 콘솔에 오류가 남지 않도록 먼저 존재 여부를 확인 */
        fetch(src, { method: 'HEAD' }).then(function (res) {
          if (!res.ok) { v.remove(); return; }
          v.src = src;
          v.play().catch(function () {});
        }).catch(function () { v.remove(); });
        return;
      }
      if (!v.isConnected || !v.src) return;
      if (on) v.play().catch(function () {}); else v.pause();
    }, { rootMargin: '300px 0px' }).observe(sec);
  })();

  /* ---------- 12. FAQ 아코디언 ---------- */
  $$('#acc .acc__item').forEach(function (item) {
    var btn = $('button', item);
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      $$('#acc .acc__item').forEach(function (o) {
        o.classList.remove('is-open');
        $('button', o).setAttribute('aria-expanded', 'false');
      });
      if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- 13. 시안용 동작: 로그인 버튼 · 문의 폼 ---------- */
  var toast = $('#toast');
  var toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2600);
  }
  $$('[data-demo-button]').forEach(function (b) {
    b.addEventListener('click', function () { say('시안 화면입니다. 업무 시스템 로그인은 연결되어 있지 않습니다.'); });
  });
  var form = $('#partnerForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#pformMsg');
      msg.classList.add('is-warn');
      msg.textContent = '시안 화면이라 실제로 전송되지는 않습니다.';
      say('시안 화면이라 문의가 전송되지 않습니다.');
    });
  }
})();
