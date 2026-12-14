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

  /* ---------- 4. 헤더: 띠 접기 + 현재 메뉴 표시 ---------- */
  var top = $('#top');
  function onScrollHeader(y) { top.classList.toggle('is-solid', y > 40); }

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
      log: {
        title: '다운로드 이력 기록',
        desc: '누가, 언제, 어떤 파일을 내려받았는지 빠짐없이 남깁니다.',
        points: ['계정 · 시간 · 파일 기록', '건수 확인', '이력 조회와 점검'],
        html: function () {
          return '<div class="pn__top"><b>다운로드 이력</b><span class="pn__btn pn__btn--line">이력 내보내기</span></div>' + table(
            [['일시'], ['계정'], ['파일', 1], ['건수'], ['구분']],
            [['00.00 00:00', 'partner_a01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_b01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_a02', '배정_0000.xlsx', '00건', T('g', '업로드')],
             ['00.00 00:00', 'partner_c01', '배정_0000.xlsx', '00건', T('b', '엑셀')],
             ['00.00 00:00', 'partner_a01', '배정_0000.xlsx', '00건', T('g', '업로드')]]);
        }
      },
      retain: {
        title: '보유기간과 파기 관리',
        desc: '동의받은 보유기간을 데이터마다 기록하고, 기간이 지나면 파기합니다.',
        points: ['행사별 보유기간', '기간 지난 DB 표시', '파기 기록 보관'],
        html: function () {
          var m = function (w) { return '<span class="meter"><i style="--w:' + w + '%"></i></span>'; };
          return '<div class="pn__top"><b>보유기간 · 파기</b><span class="pn__btn">파기 실행</span></div>' + table(
            [['묶음'], ['보유기간'], ['경과'], ['상태'], ['파기 예정일', 1]],
            [['0000년 0차 행사', '00개월', m(100), T('x', '파기 완료'), '0000.00.00'],
             ['0000년 0차 행사', '00개월', m(92), T('y', '기간 지남'), '0000.00.00'],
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

  /* 스크롤 처리 묶음 */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      onScrollHeader(y);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 11. SECURITY 배경 영상: 가까워지면 불러와 재생, 없으면 선 그림만 ---------- */
  (function () {
    var v = $('#secVideo');
    var sec = $('.security');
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
  $$('.acc .acc__item').forEach(function (item) {
    var btn = $('button', item);
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      $$('.acc .acc__item').forEach(function (o) {
        o.classList.remove('is-open');
        $('button', o).setAttribute('aria-expanded', 'false');
      });
      if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- 8. 알림 · 파트너 로그인 ---------- */
  var toast = $('#toast');
  var toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2800);
  }
  $$('[data-login-soon]').forEach(function (b) {
    b.addEventListener('click', function () { say('파트너 업무 시스템은 준비 중입니다.'); });
  });

  /* ---------- 9. 제휴 문의: 입력 확인 (시안에서는 전송하지 않음) ---------- */
  var form = $('#partnerForm');
  if (form) {
    var msg = $('#pformMsg');
    var fail = function (t, el) { msg.className = 'pform__msg is-warn'; msg.textContent = t; if (el) el.focus(); };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var need = [['company', '회사명을 적어 주세요.'], ['name', '담당자 성함을 적어 주세요.'], ['tel', '연락처를 적어 주세요.'], ['msg', '문의 내용을 적어 주세요.']];
      for (var i = 0; i < need.length; i++) if (!f[need[i][0]].value.trim()) return fail(need[i][1], f[need[i][0]]);
      if (!/^[0-9+() -]{8,20}$/.test(f.tel.value.trim())) return fail('연락처를 숫자로 다시 확인해 주세요.', f.tel);
      if (!f.agree.checked) return fail('개인정보 수집 · 이용에 동의해 주세요.', f.agree);
      msg.className = 'pform__msg is-ok';
      msg.textContent = '입력 내용을 확인했습니다. 시안 단계라 실제 접수는 오픈 후부터 됩니다.';
      say('시안 단계라 문의가 전송되지는 않습니다.');
    });
  }
  window.TB = { say: say, reduce: reduce };
})();
