/* 서브 페이지 연출 (2번 레퍼런스 서브 페이지의 구성과 수치를 따름) */
(function () {
  'use strict';
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var isSub = document.body.classList.contains('is-sub');
  var RM = doc.classList.contains('rm') || !(window.gsap && window.ScrollTrigger);
  var small = function () { return window.innerWidth <= 860; };
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var top = $('#top');

  /* 헤더: 내려가면 숨고 올리면 다시 나옴 */
  if (isSub && top) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (top.classList.contains('is-menu')) { lastY = y; return; }
      if (y > 80 && y > lastY + 4) top.classList.add('is-hide');
      else if (y < lastY - 4 || y <= 80) top.classList.remove('is-hide');
      lastY = y;
    }, { passive: true });
    top.addEventListener('focusin', function () { top.classList.remove('is-hide'); });
  }

  /* 맨 위로 버튼 */
  $$('.footer__up').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    });
  });

  /* 타임라인 단계로 바로 가기 (연출이 꺼져 있어도 동작) */
  $$('[data-tl-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var tl = $('.tl');
      if (!tl) return;
      e.preventDefault();
      var i = +a.dataset.tlGo, n = $$('.tl__steps li').length;
      var y = tl.getBoundingClientRect().top + window.scrollY;
      if (!RM) y += (i / (n - 1)) * (tl.offsetHeight - window.innerHeight) + 2;
      else { var b = $$('.tl__body>div')[i]; if (b) y = b.getBoundingClientRect().top + window.scrollY - 100; }
      window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    });
  });

  if (RM) return;

  function splitLines(p) {
    var words = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    var spans = words.map(function (w, i) {
      var s = document.createElement('span');
      s.style.display = 'inline-block';
      s.textContent = w;
      p.appendChild(s);
      if (i < words.length - 1) p.appendChild(document.createTextNode(' '));
      return s;
    });
    var lines = [], cur = null, topY = null;
    spans.forEach(function (s) {
      if (topY === null || Math.abs(s.offsetTop - topY) > 4) { cur = []; lines.push(cur); topY = s.offsetTop; }
      cur.push(s.textContent);
    });
    p.textContent = '';
    return lines.map(function (ws) {
      var l = document.createElement('span');
      l.className = 'ln';
      l.textContent = ws.join(' ');
      p.appendChild(l);
      return l;
    });
  }
  function splitChars(el) {
    var out = [];
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split('').forEach(function (c) {
            if (c === ' ' || c === '\n') { frag.appendChild(document.createTextNode(c)); return; }
            var s = document.createElement('span');
            s.className = 'ch';
            s.textContent = c;
            frag.appendChild(s);
            out.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return out;
  }

  /* 카드 묶음 등장 / 문단 등장 */
  $$('[data-fx="cards"]').forEach(function (list) {
    var items = Array.prototype.slice.call(list.children);
    gsap.set(items, { yPercent: 12, autoAlpha: 0 });
    gsap.to(items, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'sine.out', stagger: 0.1,
      scrollTrigger: { trigger: list, start: 'top ' + (small() ? '88%' : (list.dataset.start || '70%')), once: true } });
  });
  $$('[data-fx="greet"]').forEach(function (box) {
    var items = Array.prototype.slice.call(box.children);
    gsap.set(items, { y: 60, autoAlpha: 0 });
    gsap.to(items, { y: 0, autoAlpha: 1, duration: 1, ease: 'power1.out', stagger: 0.1,
      scrollTrigger: { trigger: box, start: small() ? 'top 90%' : 'top 70%', once: true } });
  });

  /* 스택 카드 사진: 카드가 올라올 때 안쪽에서 열리며 살짝 줄어듦 */
  $$('.stack__pic').forEach(function (pic) {
    var img = $('img', pic);
    gsap.fromTo(pic, { '--pc': '14%' }, { '--pc': '0%', ease: 'none',
      scrollTrigger: { trigger: pic, start: 'top 95%', end: 'top 35%', scrub: 0.5 } });
    gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none',
      scrollTrigger: { trigger: pic, start: 'top 95%', end: 'top 20%', scrub: 0.5 } });
  });

  /* ABOUT: 창 열림 → 큰 글자 축소 → 줄 단위 명멸 → 좌우가 좁아지며 퇴장 */
  (function () {
    var ov = $('.ov');
    if (!ov) return;
    var clip = $('.ov__clip', ov), bg = $('.ov__bg', ov), body = $('.ov__body', ov), typo = $('.ov__typo p', ov);
    var sm = small();
    gsap.fromTo(bg, { '--cv': sm ? '19.5%' : '18%', '--ch': sm ? '24.5%' : '41.2%', '--dim': 0, '--ovr': '16px' },
      { '--cv': '0%', '--ch': '0%', '--dim': 1, '--ovr': '0px', ease: 'none',
        scrollTrigger: { trigger: ov, start: 'top top', endTrigger: body, end: 'top top', scrub: 0.5 } });
    gsap.fromTo(typo, { opacity: 0 }, { opacity: 1, ease: 'none',
      scrollTrigger: { trigger: body, start: 'top 45%', end: 'top 8%', scrub: 0.5 } });
    gsap.to(typo, {
      scale: function () { return window.innerWidth <= 540 ? 0.5 : (small() ? 0.4 : 0.29); },
      y: function () { return 96 - (window.innerHeight - typo.offsetHeight) / 2; },
      ease: 'none',
      scrollTrigger: { trigger: body, start: 'top top', end: function () { return '+=' + window.innerHeight * 0.55; }, scrub: 0.5, invalidateOnRefresh: true }
    });
    $$('.ov__content p', ov).forEach(function (p) {
      var lines = splitLines(p);
      gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 24%', scrub: 0.5 } })
        .to(lines, { opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power2.in' })
        .to({}, { duration: 0.3 })
        .to(lines, { opacity: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out' });
    });
    gsap.fromTo(clip, { '--side': '0px', '--rad': '0px' }, {
      '--side': function () { return Math.max(20, (window.innerWidth - Math.min(1160, window.innerWidth - 48)) / 2) + 'px'; },
      '--rad': '24px', ease: 'none',
      scrollTrigger: { trigger: ov, start: 'bottom bottom', end: 'bottom 50%', scrub: 0.5, invalidateOnRefresh: true }
    });
  })();

  /* 숫자 슬롯 */
  $$('[data-slot]').forEach(function (el) {
    var digits = el.dataset.slot.split('');
    var tail = el.innerHTML.replace(/^[\d,]+/, '');
    el.innerHTML = '';
    var cols = digits.map(function (d) {
      var box = document.createElement('span');
      box.className = 'slot';
      var col = document.createElement('span');
      var seq = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      for (var i = 0; i <= +d; i++) seq.push(i);
      col.innerHTML = seq.map(function (n) { return '<b>' + n + '</b>'; }).join('');
      box.appendChild(col);
      el.appendChild(box);
      return { col: col, n: seq.length };
    });
    el.insertAdjacentHTML('beforeend', tail);
    ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: function () {
      cols.forEach(function (c, i) {
        gsap.to(c.col, { yPercent: -(c.n - 1) / c.n * 100, duration: 2.8 - (cols.length - 1 - i) * (1.4 / cols.length), ease: 'power1.inOut' });
      });
    } });
  });

  /* BUSINESS: 호버하면 단어 사이로 사진이 펼쳐지는 목차 */
  if (fine) $$('.bidx__a').forEach(function (a) {
    var pic = $('i', a);
    if (!pic) return;
    a.addEventListener('mouseenter', function () {
      gsap.to(pic, { width: Math.min(300, window.innerWidth * 0.2), margin: '0 0.22em', autoAlpha: 1, duration: 0.5, ease: 'power2.out', overwrite: true });
    });
    a.addEventListener('mouseleave', function () {
      gsap.to(pic, { width: 0, margin: 0, autoAlpha: 0, duration: 0.5, ease: 'power2.out', overwrite: true });
    });
  });

  /* BUSINESS: 사업 카드. 아래 가운데 창이 전체로 열리고 설명이 글자 단위로 밝아짐 */
  $$('.bcard').forEach(function (card) {
    var bg = $('.bcard__bg', card), desc = $('.bcard__desc', card), tags = $('.bcard__tags', card);
    var chars = splitChars(desc);
    var sm = small();
    var tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: card, start: 'top top', end: card.hasAttribute('data-cover') ? 'bottom 200%' : 'bottom bottom', scrub: 0.5,
        onUpdate: function () { card.classList.toggle('is-lit', tl.time() > 0.4); } } });
    tl.fromTo(bg, { '--t': sm ? '80%' : '66.5%', '--h': sm ? '48px' : '33.3%', '--r2': '16px' },
        { '--t': '0%', '--h': sm ? '0px' : '0%', '--r2': '0px', duration: 0.7 }, 0)
      .to(desc, { opacity: 1, duration: 0.15 }, 0.7)
      .to(chars, { opacity: 1, duration: 0.05, stagger: 0.4 / Math.max(1, chars.length) }, 0.85)
      .to(tags, { opacity: 1, duration: 0.1 }, 1.3)
      .to({}, { duration: 0.45 });
  });

  /* 가운데 겹쳐 있다가 펼쳐지는 카드 */
  $$('.fan').forEach(function (list) {
    var items = Array.prototype.slice.call(list.children);
    var mid = function () { var r = list.getBoundingClientRect(); return r.left + r.width / 2; };
    gsap.set(items, { x: function (i, el) { var r = el.getBoundingClientRect(); return mid() - (r.left + r.width / 2); },
      autoAlpha: function (i) { return i ? 0 : 1; }, zIndex: function (i) { return items.length - i; } });
    ScrollTrigger.create({ trigger: list, start: 'top 60%', once: true, onEnter: function () {
      gsap.set(items, { autoAlpha: 1 });
      gsap.to(items, { x: 0, duration: 0.8, ease: 'power2.inOut', stagger: 0.05 });
    } });
  });

  /* PROCESS: 단계 타임라인. 스크롤은 "몇 단계인가"만 정하고 전환은 짧게 재생 */
  (function () {
    var tl = $('.tl');
    if (!tl) return;
    var ol = $('.tl__steps', tl), steps = $$('.tl__steps li', tl), bodies = $$('.tl__body>div', tl), pics = $$('.tl__pics img', tl);
    var active = -1;
    gsap.set(pics, { autoAlpha: 0 });
    function set(i) {
      if (i === active) return;
      steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      bodies.forEach(function (b, k) { b.classList.toggle('is-on', k === i); });
      gsap.to(ol, { y: -steps[i].offsetTop, duration: 0.4, ease: 'power2.out', overwrite: true });
      if (pics[active]) gsap.to(pics[active], { autoAlpha: 0, scale: 0.98, duration: 0.4, ease: 'power3.inOut', overwrite: true });
      if (pics[i]) gsap.fromTo(pics[i], { autoAlpha: 0, scale: 1.03 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power3.out', overwrite: true });
      active = i;
    }
    set(0);
    ScrollTrigger.create({ trigger: tl, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) {
        var raw = self.progress * (steps.length - 1);
        var i = Math.floor(raw);
        if (raw - i >= 0.4) i++;
        set(Math.min(i, steps.length - 1));
      } });
  })();

  /* PROCESS: 계단 막대 */
  $$('.stairs').forEach(function (st) {
    var bars = Array.prototype.slice.call(st.children);
    var inner = bars.map(function (b) { return b.firstElementChild; });
    var rows = $$('.rows span', st.parentNode);
    var t = gsap.timeline({ scrollTrigger: { trigger: st, start: small() ? 'top 85%' : 'top 60%', once: true } });
    if (small()) t.from(bars, { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' });
    else t.from(bars, { scaleY: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 })
      .from(inner, { y: 15, autoAlpha: 0, duration: 0.5, stagger: 0.05 }, '-=0.75')
      .from(rows, { y: 15, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, '-=0.3');
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
