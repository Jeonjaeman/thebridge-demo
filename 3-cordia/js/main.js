/* THE BRIDGE main demo 3 */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  var header = doc.getElementById('header');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  var lenis = null;

  /* ---------- missing asset guard: keep placeholder backgrounds visible ---------- */
  function guardMedia() {
    doc.querySelectorAll('img').forEach(function (img) {
      var bad = function () { img.classList.add('noimg'); };
      if (img.complete && img.naturalWidth === 0) bad();
      img.addEventListener('error', bad);
    });
  }

  /* ---------- intro: page fades in when the hero video starts (or after 1s) ---------- */
  function start() {
    var vd = doc.getElementById('vis_vd');
    var open = function () { body.classList.add('open'); };
    if (vd) {
      vd.addEventListener('playing', open);
      var src = vd.querySelector('source');
      if (src) src.addEventListener('error', function () { vd.classList.add('noposter'); });
      if (reduce) { vd.removeAttribute('autoplay'); vd.pause(); }
    }
    setTimeout(open, 1000);
  }

  /* ---------- bridge illustration: hanger cables computed from the main cable curve ---------- */
  function buildBridge() {
    var g = doc.querySelector('#bridge_svg .cables');
    if (!g) return;
    var NS = 'http://www.w3.org/2000/svg';
    var q = function (p0, p1, p2, t) { return (1 - t) * (1 - t) * p0 + 2 * t * (1 - t) * p1 + t * t * p2; };
    var add = function (x, y) {
      if (y > 148) return;
      var l = doc.createElementNS(NS, 'line');
      l.setAttribute('x1', x.toFixed(1)); l.setAttribute('x2', x.toFixed(1));
      l.setAttribute('y1', y.toFixed(1)); l.setAttribute('y2', '154');
      g.appendChild(l);
    };
    var spans = [
      [[0, 150], [110, 132], [180, 24], 9],
      [[180, 24], [320, 262], [460, 24], 15],
      [[460, 24], [530, 132], [640, 150], 9]
    ];
    spans.forEach(function (s) {
      for (var i = 1; i < s[3]; i++) {
        var t = i / s[3];
        add(q(s[0][0], s[1][0], s[2][0], t), q(s[0][1], s[1][1], s[2][1], t));
      }
    });
  }

  /* ---------- smooth scroll with long inertia (desktop only) ---------- */
  function smoothScroll() {
    if (reduce || isTouch || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ lerp: 0.055, wheelMultiplier: 0.9, smoothWheel: true });
    var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  function scrollToTarget(el) {
    var wide = window.innerWidth > 900;
    var off = 0;
    if (el.id === 'home') off = 0;
    else if (el.id === 'about') off = wide ? Math.round(window.innerWidth * 0.07) : 0;
    else off = -(header.querySelector('.head_in').offsetHeight - 1);
    var y = Math.max(0, el.getBoundingClientRect().top + window.pageYOffset + off);
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- reveal on scroll (.mo + data-trigger) ---------- */
  var moEls = [];
  function moActive() {
    var vh = window.innerHeight;
    for (var i = moEls.length - 1; i >= 0; i--) {
      var el = moEls[i];
      if (el.getBoundingClientRect().top < vh * parseFloat(el.dataset.trigger || 0.8)) {
        el.classList.add('active');
        moEls.splice(i, 1);
        if (el.id === 'compare') nudgeCompare();
      }
    }
  }

  /* ---------- parallax on full-bleed images + hero text drift ---------- */
  var parEls = [];
  var visBox = doc.getElementById('vis_box');
  function parallax() {
    if (reduce) return;
    var vh = window.innerHeight;
    var sy = window.pageYOffset;
    if (visBox && sy < vh) {
      visBox.style.transform = 'translate3d(0,' + (sy * 0.22).toFixed(1) + 'px,0)';
      visBox.style.opacity = Math.max(0, 1 - sy / (vh * 0.75)).toFixed(3);
    }
    parEls.forEach(function (el) {
      var r = el.parentNode.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      el.style.transform = 'translate3d(0,' + (p * -6).toFixed(2) + '%,0) scale(1.14)';
    });
  }

  var ticking = false;
  var sections = [];
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      header.classList.toggle('bl', window.pageYOffset > 50);
      moActive();
      parallax();
      currentMenu();
    });
  }

  /* ---------- current section marker in the header menu ---------- */
  function currentMenu() {
    var line = window.innerHeight * 0.45;
    var cur = 'home';
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) cur = s.id; });
    doc.querySelectorAll('.menu a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('href') === '#' + cur);
    });
  }

  /* ---------- before / after compare ---------- */
  var compare = doc.getElementById('compare');
  var range = doc.getElementById('compare_range');
  var touched = false;
  function moveDivisor() {
    if (compare && range) compare.style.setProperty('--pos', range.value + '%');
  }
  function nudgeCompare() {
    if (reduce || !range) return;
    var from = 82, to = 50, t0 = null, dur = 1700;
    var step = function (t) {
      if (touched) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      range.value = from + (to - from) * e;
      moveDivisor();
      if (k < 1) requestAnimationFrame(step);
    };
    range.value = from; moveDivisor();
    setTimeout(function () { requestAnimationFrame(step); }, 500);
  }

  /* ---------- film popup ---------- */
  function filmPop() {
    var pop = doc.getElementById('film');
    var vd = doc.getElementById('film_vd');
    var btn = doc.getElementById('film_open');
    if (!pop || !btn) return;
    pop.hidden = false;
    var close = function () {
      pop.classList.remove('on');
      if (vd) vd.pause();
      if (lenis) lenis.start();
      btn.focus();
    };
    btn.addEventListener('click', function () {
      pop.classList.add('on');
      if (lenis) lenis.stop();
      if (vd) { var p = vd.play(); if (p && p.catch) p.catch(function () {}); }
      pop.querySelector('.close').focus();
    });
    pop.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', close); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pop.classList.contains('on')) close();
    });
  }

  /* ---------- nav / anchors ---------- */
  function nav() {
    var btn = doc.querySelector('.nav_btn');
    var setNav = function (on) {
      header.classList.toggle('nav_on', on);
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? '메뉴 닫기' : '메뉴 열기');
      if (lenis) { on ? lenis.stop() : lenis.start(); }
      body.style.overflow = on ? 'hidden' : '';
    };
    btn.addEventListener('click', function () { setNav(!header.classList.contains('nav_on')); });
    doc.querySelectorAll('[data-move]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var el = doc.querySelector(a.getAttribute('href'));
        if (!el) return;
        e.preventDefault();
        if (header.classList.contains('nav_on')) setNav(false);
        scrollToTarget(el);
      });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && header.classList.contains('nav_on')) setNav(false);
    });
  }

  /* ---------- init ---------- */
  guardMedia();
  buildBridge();
  moEls = Array.prototype.slice.call(doc.querySelectorAll('.mo'));
  parEls = Array.prototype.slice.call(doc.querySelectorAll('[data-parallax]'));
  sections = ['home', 'about', 'business', 'process', 'security', 'partnership']
    .map(function (id) { return doc.getElementById(id); }).filter(Boolean);
  if (range) {
    range.addEventListener('input', function () { touched = true; moveDivisor(); });
    range.addEventListener('pointerdown', function () { touched = true; });
    moveDivisor();
  }
  nav();
  filmPop();
  start();
  smoothScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  onScroll();
})();
