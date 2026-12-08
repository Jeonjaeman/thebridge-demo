/*
 * THE BRIDGE 메인 시안 2
 * 구성: Lenis 부드러운 스크롤 + GSAP ScrollTrigger 스크럽, 영상 currentTime 스크럽,
 *       clip-path 창 확장, WebGL 셰이더 배경 2종, three.js 점 구(프로세스), 드래그 카드
 */
(function () {
  'use strict';

  var doc = document.documentElement;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RM = reduce || !hasGsap;           // 정적 배치로 보여 줄지 여부
  if (RM) doc.classList.add('rm');

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var isSmall = function () { return window.innerWidth <= 860; };
  var lenis = null;

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ nullTargetWarn: false });
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------------------------------------------------------
   * 부드러운 스크롤
   * --------------------------------------------------------- */
  function smoothScroll() {
    if (RM || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToY(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------------
   * 헤더: 내려가면 숨고, 올리면 흰 바탕으로 다시 나옴
   * --------------------------------------------------------- */
  function header() {
    var el = $('#header');
    var links = $$('.gnb a');
    var goTop = $('.go-top');
    var ids = ['home', 'about', 'business', 'process', 'security', 'partnership'];
    var last = window.scrollY;
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY;
      var vh = window.innerHeight;

      if (!document.body.classList.contains('menu-open')) {
        if (Math.abs(y - last) > 10) {
          if (y > last && y > vh * 0.6) {
            el.classList.add('is-hidden');
          } else if (y < last) {
            el.classList.remove('is-hidden');
            el.classList.toggle('is-sticky', y > 10);
          }
          last = y;
        }
        if (y <= 10) { el.classList.remove('is-sticky', 'is-hidden'); }
      }

      goTop.classList.toggle('is-show', y > vh);

      var probe = y + vh * 0.45;
      var current = ids[0];
      ids.forEach(function (id) {
        var s = document.getElementById(id);
        if (s && s.getBoundingClientRect().top + y <= probe) current = id;
      });
      links.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + current); });
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------------------------------------------------------
   * 모바일 메뉴 + 앵커 이동
   * --------------------------------------------------------- */
  function navigation() {
    var toggle = $('.menu-toggle');
    var mnav = $('#mnav');

    function setMenu(open) {
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (lenis) { open ? lenis.stop() : lenis.start(); }
      else { document.body.style.overflow = open ? 'hidden' : ''; }
    }
    toggle.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) setMenu(false); });

    // 고정(pin) 구간이 긴 섹션은 내용이 보이는 지점으로 조금 더 내려서 도착
    var offsetVh = { business: 1.0 };

    document.addEventListener('click', function (e) {
      var inert = e.target.closest('[data-demo-inert]');
      if (inert) { e.preventDefault(); return; }
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (!id) { e.preventDefault(); return; }
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      var y = target.getBoundingClientRect().top + window.scrollY;
      if (!RM && offsetVh[id]) y += offsetVh[id] * window.innerHeight;
      if (id === 'home') y = 0;
      scrollToY(Math.round(y));
    });
  }

  /* ---------------------------------------------------------
   * 첫 화면: 문구 3개가 차례로 바뀜
   * --------------------------------------------------------- */
  function visualTitles() {
    if (RM) return;
    var titles = $$('.visual__title');
    var bars = $$('.visual__pager span i');
    var HOLD = 5.2;
    var idx = 0;

    function show(i, first) {
      var prev = titles[idx];
      var cur = titles[i];
      if (!first && prev !== cur) {
        gsap.killTweensOf(prev.children);
        gsap.to(prev.children, { opacity: 0, duration: 0.3, ease: 'power1.out', onComplete: function () { prev.classList.remove('is-active'); gsap.set(prev, { opacity: 0 }); } });
      }
      cur.classList.add('is-active');
      gsap.set(cur, { opacity: 1 });
      gsap.killTweensOf(cur.children);
      gsap.fromTo(cur.children, { y: 35, opacity: 0, rotation: 0.1 }, { y: 0, opacity: 1, rotation: 0, force3D: true, ease: 'power2.out', duration: 1.1, delay: first ? 0.5 : 0.3, stagger: 0.15 });

      bars.forEach(function (b, k) {
        gsap.killTweensOf(b);
        gsap.set(b, { scaleX: k < i ? 1 : 0 });
        b.parentNode.classList.toggle('is-active', k === i);
      });
      gsap.to(bars[i], { scaleX: 1, duration: HOLD, ease: 'none', onComplete: function () { show((i + 1) % titles.length, false); } });
      idx = i;
    }
    show(0, true);

    gsap.from('.header__inner > *', { y: -24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: 0.2, clearProps: 'all' });
  }

  /* ---------------------------------------------------------
   * ABOUT: 영상 스크롤 스크럽 + 플레인 위로 커지는 문구
   * --------------------------------------------------------- */
  function heroMotion() {
    var hero = $('.hero');
    var visual = $('.hero__visual');
    var space = $('.hero__space');
    var typo = $('.hero__typo');
    var text = $('.hero__typo-text');
    var fallback = $('.hero__fallback');
    var video = $('.hero__video');

    // 영상 준비 (파일이 없으면 CSS 장면이 그대로 남는다)
    var dur = 0, ready = false, want = 0;
    function seek() {
      if (!ready || !dur || video.seeking) return;
      var t = clamp(want * dur, 0.01, Math.max(0.01, dur - 0.05));
      if (Math.abs(video.currentTime - t) > 0.008) video.currentTime = t;
    }
    if (video && video.dataset.src) {
      video.addEventListener('error', function () { if (video.parentNode) video.parentNode.removeChild(video); ready = false; }, { once: true });
      video.addEventListener('canplaythrough', function () {
        if (ready) return;
        ready = true;
        dur = video.duration || 0;
        video.classList.add('is-ready');
        seek();
      });
      video.addEventListener('seeked', seek);
      // 통째로 받아 blob 주소로 넣는다: Range 요청을 지원하지 않는 서버에서도 프레임 이동이 되고,
      // 전부 내려받은 뒤라 스크롤 중 버퍼링이 없다
      var dropVideo = function () { if (video.parentNode) video.parentNode.removeChild(video); };
      if (window.fetch && window.URL && URL.createObjectURL) {
        fetch(video.dataset.src)
          .then(function (r) { if (!r.ok) throw new Error('no video'); return r.blob(); })
          .then(function (b) { video.src = URL.createObjectURL(b); video.load(); })
          .catch(dropVideo);
      } else {
        video.src = video.dataset.src;
        video.load();
      }
    }

    if (RM) { fallback.style.setProperty('--p', '0.7'); want = 0.7; return; }

    // 1) 영상 프레임 스크롤: 섹션이 화면 아래에서 들어올 때부터 플레인이 절반 올라올 때까지
    var proxy = { v: 0 };
    gsap.to(proxy, {
      v: 1, ease: 'none',
      scrollTrigger: {
        trigger: hero,
        start: function () { return isSmall() ? 'top 20%' : 'top bottom'; },
        endTrigger: space, end: 'top 50%', scrub: 0.4, invalidateOnRefresh: true
      },
      onUpdate: function () {
        want = proxy.v;
        fallback.style.setProperty('--p', proxy.v.toFixed(4));
        seek();
      }
    });

    // 2) 문구: 영상 아래쪽에 작게 붙어 있다가, 플레인이 닿으면 남색으로 바뀌며 올라가면서 커짐
    var m = { vh: 0, s0: 0.29, sf: 0, F: 1 };
    function measure() {
      gsap.set(text, { clearProps: 'transform' });
      m.vh = visual.offsetHeight;
      m.s0 = isSmall() ? 0.6 : 0.29;
      var T0 = text.offsetTop;
      var H = text.offsetHeight;
      var rest = m.vh - T0;
      var T1 = Math.max(rest - m.s0 * H, m.vh * 0.06);
      m.sf = rest;
      m.F = Math.max(1, T0 - T1);
    }
    function render(s) {
      var follow = clamp(s - m.sf, 0, m.F);
      var p = follow / m.F;
      var fade = 1 - clamp((s - m.vh * 1.68) / (m.vh * 0.2), 0, 1);
      gsap.set(text, { y: -follow, scale: m.s0 + (1 - m.s0) * p, opacity: fade });
      typo.classList.toggle('is-on-plane', follow > 0);
    }
    ScrollTrigger.create({
      trigger: hero, start: 'top top',
      end: function () { return '+=' + visual.offsetHeight * 2; },
      onRefresh: function (self) { measure(); render(self.progress * m.vh * 2); },
      onUpdate: function (self) { render(self.progress * m.vh * 2); }
    });
    measure(); render(0);

    // 3) 슬로건: 가운데 작은 창이 화면 전체로 열림
    var slogan = $('.slogan');
    var cover = $('.slogan__cover');
    var overlay = $('.slogan__overlay');
    var bg = $('.slogan__bg');
    var bgItems = $$('span', bg);
    var lines = $$('.slogan__line');

    gsap.set(bgItems[1], { autoAlpha: 0 });
    gsap.set(lines, { y: 40, autoAlpha: 0 });

    gsap.timeline({
      scrollTrigger: { trigger: slogan, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }
    })
      .fromTo(bg, { scale: 1.35 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .to(cover, { autoAlpha: 0, ease: 'none', duration: 0.04 }, 0)
      .fromTo(overlay,
        { '--cv': function () { return isSmall() ? '19.5%' : '18%'; }, '--ch': function () { return isSmall() ? '24.5%' : '41.2%'; } },
        { '--cv': '0%', '--ch': '0%', ease: 'none', duration: 0.54 }, 0.06)
      .to(bgItems[1], { autoAlpha: 1, ease: 'none', duration: 0.35 }, 0.5)
      .to(lines, { y: 0, autoAlpha: 1, ease: 'none', duration: 0.2, stagger: { amount: 0.25 } }, 0.65)
      .to({}, { duration: 0.2 }, 1.1);
  }

  /* ---------------------------------------------------------
   * 철학 · 비전: 고정된 배경 위에서 문장 두 개가 교체
   * --------------------------------------------------------- */
  function creedMotion() {
    if (RM) return;
    var creed = $('.creed');
    var items = $$('.creed__item', creed);
    gsap.set(items, { y: 40, opacity: 0 });
    gsap.timeline({
      scrollTrigger: { trigger: creed, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }
    })
      .to(items[0], { y: 0, opacity: 1, force3D: true, ease: 'sine.out', duration: 0.2 })
      .to(items[0], { y: -40, opacity: 0, force3D: true, ease: 'sine.in', duration: 0.2 }, '+=.2')
      .to(items[1], { y: 0, opacity: 1, force3D: true, ease: 'sine.out', duration: 0.2 }, '+=.05')
      .to({}, { duration: 0.15 });
  }

  /* ---------------------------------------------------------
   * BUSINESS: 두 단어 사이 선이 창으로 열리고, 사업 3개가 차례로 전환
   * --------------------------------------------------------- */
  function sectorMotion(layers) {
    if (RM) return;
    var sector = $('.sector');
    var kw = $('.sector__keyword');
    var wa = $('.sector__keyword-a');
    var wb = $('.sector__keyword-b');
    var line = $('.sector__keyword-line > span');
    var second = $('.sector__second');
    var overlay = $('.sector__second-overlay');
    var items = $$('.sector__business > li');
    var contents = $$('.sector__biz-content');
    var pager = $('.sector__pager');
    var pagerItems = $$('li', pager);
    var mask = { p: 0 };
    var activeIdx = -1;
    var tl;

    function setWords() {
      kw.style.setProperty('--a-w', wa.offsetWidth + 'px');
      kw.style.setProperty('--b-w', wb.offsetWidth + 'px');
    }
    function endWidth() {
      if (window.innerWidth <= 540) return window.innerWidth * 1.7;
      var wrap = kw.parentNode;
      var cs = getComputedStyle(wrap);
      return wrap.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }
    function endHeight() { return Math.max(wa.offsetHeight, wb.offsetHeight); }

    // 선의 현재 위치를 두 번째 층의 clip-path 값으로 환산
    function maskOffset() {
      var s = second.getBoundingClientRect();
      var l = line.getBoundingClientRect();
      if (!s.width || !s.height) return [50, 50, 50, 50];
      var bx = 0.5 / s.width * 100, by = 0.5 / s.height * 100;
      return [
        Math.max(0, (l.top - s.top) / s.height * 100 + by),
        Math.max(0, (s.right - l.right) / s.width * 100 + bx),
        Math.max(0, (s.bottom - l.bottom) / s.height * 100 + by),
        Math.max(0, (l.left - s.left) / s.width * 100 + bx)
      ];
    }
    function syncMask() {
      var o = maskOffset();
      var p = mask.p;
      second.style.setProperty('--mt', (o[0] * (1 - p)).toFixed(4) + '%');
      second.style.setProperty('--mr', (o[1] * (1 - p)).toFixed(4) + '%');
      second.style.setProperty('--mb', (o[2] * (1 - p)).toFixed(4) + '%');
      second.style.setProperty('--ml', (o[3] * (1 - p)).toFixed(4) + '%');
    }
    function setActive(idx) {
      if (idx === activeIdx) return;
      activeIdx = idx;
      items.forEach(function (it, i) {
        it.classList.toggle('is-active', i <= idx);
        it.classList.toggle('is-end', i < idx);
      });
      pagerItems.forEach(function (it, i) { it.classList.toggle('is-active', i === idx); });
    }
    function onTick() {
      var t = tl.time();
      var biz = tl.labels.biz;
      setActive(t >= biz + 3.5 ? 2 : (t >= biz + 1 ? 1 : 0));
      if (layers.tunnel) layers.tunnel.setPaused(mask.p >= 1);
    }

    setWords();
    gsap.set(kw, { opacity: 0 });
    gsap.set(overlay, { autoAlpha: 1 });
    gsap.set(contents, { autoAlpha: 0 });
    syncMask();

    ScrollTrigger.addEventListener('refreshInit', function () {
      gsap.set(kw, { clearProps: 'width,height' });
      setWords();
    });

    tl = gsap.timeline({
      onUpdate: onTick,
      scrollTrigger: {
        trigger: sector, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
        onRefresh: function () { syncMask(); }
      }
    });

    tl.to(kw, { opacity: 1, duration: 1 }, 0.5)
      .to(kw, { height: endHeight, ease: 'none', duration: 1, onUpdate: syncMask }, 2)
      .to(kw, { width: endWidth, ease: 'none', duration: 2, onUpdate: syncMask }, 2)
      .to({}, { duration: 0.5 }, 4)
      .addLabel('expand')
      .to(mask, { p: 1, ease: 'none', duration: 2, onUpdate: syncMask }, 'expand')
      .to(overlay, { autoAlpha: 0, ease: 'none', duration: 0.8 }, 'expand+=.2')
      .to(contents, { autoAlpha: 1, ease: 'none', duration: 1 }, 'expand+=1.5')
      .to(pager, { opacity: 1, ease: 'none', duration: 0.6 }, 'expand+=1.6')
      .to({}, { duration: 0.5 }, 'expand+=2.5')
      .addLabel('biz')
      .to({}, { duration: 1 })       // 01 유지 후 02
      .to({}, { duration: 2.5 })     // 02 유지 후 03
      .to({}, { duration: 2.5 });    // 03 유지
  }

  /* ---------------------------------------------------------
   * WebGL 셰이더 배경 (빛줄기, 터널)
   * --------------------------------------------------------- */
  var SHADERS = {
    rays: [
      'precision highp float;',
      'uniform vec2 uRes; uniform float uTime;',
      'float hash(float n){return fract(sin(n)*43758.5453123);}',
      'float noise(float x){float i=floor(x);float f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}',
      'void main(){',
      '  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
      '  float asp=uRes.x/uRes.y;',
      '  vec2 c=vec2(-.26*asp,-.34);',
      '  vec2 p=uv-c;',
      '  float r=length(p);',
      '  float a=atan(p.y,p.x);',
      '  float aa=a+.55*sin(r*1.25-uTime*.11)+.12*sin(r*4.-uTime*.2);',
      '  float s=0.;',
      '  s+=pow(noise(aa*26.+uTime*.20),5.)*.9;',
      '  s+=pow(noise(aa*71.-uTime*.16+7.3),8.)*.9;',
      '  s+=pow(noise(aa*163.+uTime*.09+3.1),12.)*.7;',
      '  float fall=smoothstep(.02,.3,r)*exp(-r*.62);',
      '  float core=exp(-r*7.)*1.4+exp(-r*2.2)*.22;',
      '  vec3 cA=vec3(.10,.86,.58);',
      '  vec3 cB=vec3(.36,.56,1.);',
      '  vec3 col=mix(cB,cA,.5+.5*sin(aa*2.4+uTime*.17));',
      '  vec3 bg=mix(vec3(.010,.028,.085),vec3(.020,.065,.19),clamp(uv.y+.55,0.,1.));',
      '  float voidM=smoothstep(.15,.75,length((uv-vec2(-.62*asp,.42))*vec2(.8,1.)));',
      '  vec3 o=bg+(col*s*fall*1.9+vec3(.72,1.,.88)*core)*mix(.25,1.,voidM);',
      '  o*=1.-.28*dot(uv,uv);',
      '  gl_FragColor=vec4(o,1.);',
      '}'
    ].join('\n'),
    tunnel: [
      'precision highp float;',
      'uniform vec2 uRes; uniform float uTime;',
      'void main(){',
      '  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
      '  float asp=uRes.x/uRes.y;',
      '  uv.y+=.02;',
      '  vec2 hw=vec2(max(asp*.5,.36)*1.04,.58);',
      '  vec2 q=abs(uv)/hw;',
      '  float d=max(q.x,q.y);',
      '  float z=1./max(d,.03);',
      '  float t=uTime*.085;',
      '  float k=z*1.05-t;',
      '  float g=abs(fract(k)-.5);',
      '  float line=smoothstep(.05,.012,g);',
      '  float glow=smoothstep(.5,0.,g);',
      '  float depthFade=exp(-(z-1.)*.36);',
      '  float side=step(q.y,q.x);',
      '  float top=(1.-side)*step(0.,uv.y);',
      '  float flo=(1.-side)*step(uv.y,0.);',
      '  float wallM=side+top*.5+flo*.16;',
      '  vec3 cA=vec3(.10,.86,.58);',
      '  vec3 cB=vec3(.30,.46,1.);',
      '  vec3 col=mix(cB,cA,.5+.5*sin(z*.8-t*3.));',
      '  vec3 bg=mix(vec3(.004,.010,.035),vec3(.014,.045,.14),smoothstep(0.,1.1,d));',
      '  vec3 o=bg+col*(line*1.25+glow*glow*.2)*depthFade*wallM;',
      '  o+=col*.07*flo*glow*depthFade;',
      '  float wall=1.-g*2.;',
      '  o+=vec3(.015,.045,.13)*wall*wall*depthFade*(side+top*.4);',
      '  o*=smoothstep(.015,.2,d)*.92+.08;',
      '  o*=1.-.3*dot(uv,uv);',
      '  gl_FragColor=vec4(o,1.);',
      '}'
    ].join('\n')
  };

  function glLayer(canvas, frag) {
    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) { canvas.style.display = 'none'; return null; }

    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    var fs = compile(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) { canvas.style.display = 'none'; return null; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return null; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'uRes');
    var uTime = gl.getUniformLocation(prog, 'uTime');

    var visible = false, paused = false, raf = 0, t0 = performance.now();

    function resize() {
      var scale = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(2, Math.round(canvas.clientWidth * scale));
      var h = Math.max(2, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    }
    function draw(time) {
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop() {
      raf = 0;
      if (!visible || paused) return;
      draw((performance.now() - t0) / 1000 + 20);
      raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && visible && !paused && !RM) raf = requestAnimationFrame(loop); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible && RM) draw(23);
        kick();
      }).observe(canvas);
    } else { visible = true; kick(); }
    draw(23);

    return { setPaused: function (v) { if (paused !== v) { paused = v; kick(); } } };
  }

  function shaderLayers() {
    var out = {};
    $$('canvas.gl[data-shader]').forEach(function (c) {
      var name = c.dataset.shader;
      if (SHADERS[name]) out[name] = glLayer(c, SHADERS[name]);
    });
    return out;
  }

  /* ---------------------------------------------------------
   * PROCESS: three.js 점 구
   *  단계가 올라갈수록 확인을 통과한 점만 밝게 남는다
   * --------------------------------------------------------- */
  function createSphere(container) {
    var THREE = window.THREE;
    if (!THREE) return null;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }

    var canvas = renderer.domElement;
    var labelsWrap = $('.globe__labels', container);
    var labels = $$('.globe__label', container);
    container.insertBefore(canvas, labelsWrap);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    camera.position.set(0, 0, 4.9);
    var tilt = new THREE.Group();
    var spin = new THREE.Group();
    tilt.rotation.x = 0.2;
    tilt.add(spin); scene.add(tilt);

    // 위도 줄 단위로 점을 배치
    var pos = [], rank = [], grp = [], seed = [];
    var step = window.innerWidth <= 860 ? 3.6 : 2.7;
    function field(x, y, z) {
      var n = Math.sin(x * 3.1 + 1.3) * Math.sin(y * 2.7 + 0.7) * Math.sin(z * 3.3 + 2.1)
        + 0.5 * Math.sin(x * 6.2 + y * 5.1 + 0.4) * Math.sin(z * 5.7 - y * 2.2);
      return clamp(n / 1.5 * 0.5 + 0.5, 0, 1);
    }
    for (var lat = -84; lat <= 84; lat += step) {
      var cr = Math.cos(lat * Math.PI / 180);
      var count = Math.max(1, Math.round(360 / step * cr));
      for (var i = 0; i < count; i++) {
        var lng = (i / count) * Math.PI * 2 + (lat * 0.11);
        var y = Math.sin(lat * Math.PI / 180);
        var x = cr * Math.sin(lng), z = cr * Math.cos(lng);
        pos.push(x, y, z);
        rank.push(clamp(field(x, y, z) * 0.72 + Math.random() * 0.28, 0, 1));
        grp.push(Math.floor(Math.random() * 3));
        seed.push(Math.random());
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aRank', new THREE.Float32BufferAttribute(rank, 1));
    geo.setAttribute('aGroup', new THREE.Float32BufferAttribute(grp, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));

    var uniforms = { uStage: { value: 0 }, uTime: { value: 0 }, uSize: { value: 5 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms, transparent: true, depthWrite: false,
      vertexShader: [
        'attribute float aRank; attribute float aGroup; attribute float aSeed;',
        'uniform float uStage; uniform float uTime; uniform float uSize;',
        'varying vec3 vCol; varying float vA;',
        'void main(){',
        '  vec4 mv=modelViewMatrix*vec4(position,1.);',
        '  float s1=clamp(uStage,0.,1.), s2=clamp(uStage-1.,0.,1.), s3=clamp(uStage-2.,0.,1.), s4=clamp(uStage-3.,0.,1.);',
        '  float p1=step(aRank,.66);',   // 동의서 검수 통과
        '  float p2=step(aRank,.42);',   // 2차 확인 완료
        '  vec3 dim=vec3(.16,.22,.62);',
        '  vec3 blue=vec3(.36,.47,1.);',
        '  vec3 green=vec3(.12,.86,.57);',
        '  vec3 mint=vec3(.66,.98,.84);',
        '  vec3 col=mix(dim,blue,s1);',
        '  float a=mix(.55,.95,s1);',
        '  float size=1.;',
        '  col=mix(col,mix(dim*.75,green,p1),s2);',
        '  a=mix(a,mix(.32,1.,p1),s2);',
        '  col=mix(col,mix(mix(dim*.6,green*.55,p1),mint,p2),s3);',
        '  a=mix(a,mix(mix(.2,.5,p1),1.,p2),s3);',
        '  size+=p2*s3*.55;',
        '  vec3 gc=aGroup<.5?green:(aGroup<1.5?mint:vec3(.62,.80,1.));',
        '  col=mix(col,mix(col,gc,p2),s4);',
        '  float tw=.82+.18*sin(uTime*1.6+aSeed*40.);',
        '  a*=mix(1.,tw,max(s1,p2));',
        '  size*=1.+p2*s4*.25*sin(uTime*2.2+aSeed*30.);',
        '  vCol=col; vA=a;',
        '  gl_PointSize=uSize*size*(4.9/-mv.z);',
        '  gl_Position=projectionMatrix*mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vCol; varying float vA;',
        'void main(){',
        '  float d=length(gl_PointCoord-.5);',
        '  if(d>.5) discard;',
        '  float a=smoothstep(.5,.34,d)*vA;',
        '  gl_FragColor=vec4(vCol,a);',
        '}'
      ].join('\n')
    });
    var points = new THREE.Points(geo, mat);
    spin.add(points);

    // 뒤쪽 점을 가리는 어두운 구 + 가장자리 빛
    var core = new THREE.Mesh(
      new THREE.SphereGeometry(0.985, 64, 64),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
        fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-max(dot(normalize(vN),normalize(vV)),0.),2.4); vec3 c=mix(vec3(.006,.016,.05),vec3(.18,.34,.95),f*.85); c+=vec3(.05,.42,.3)*pow(f,5.); gl_FragColor=vec4(c,1.); }'
      })
    );
    scene.add(core);

    // 바깥 궤도 선 (입체감)
    function ring(radius, rx, rz, opacity) {
      var pts = [];
      for (var k = 0; k <= 128; k++) { var a = k / 128 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)); }
      var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x5fe6b4, transparent: true, opacity: opacity }));
      l.rotation.set(rx, 0, rz);
      scene.add(l);
      return l;
    }
    var ringA = ring(1.1, 1.25, 0.22, 0.26);
    var ringB = ring(1.1, 1.05, -0.5, 0.13);

    // 라벨 기준점
    var anchorDef = [{ lat: 24, lng: 0 }, { lat: -12, lng: 78 }, { lat: 30, lng: 150 }, { lat: -8, lng: 228 }];
    var anchors = anchorDef.map(function (d) {
      var o = new THREE.Object3D();
      var la = d.lat * Math.PI / 180, lo = d.lng * Math.PI / 180;
      o.position.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
      spin.add(o);
      return o;
    });

    var state = { stage: 0, focus: -1, rotY: 0.4, labels: false, w: 0, h: 0, visible: false, dragging: false, hold: 0 };
    var v3 = new THREE.Vector3();
    var raf = 0, lastT = performance.now();

    function resize() {
      var w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      if (w !== state.w || h !== state.h) {
        state.w = w; state.h = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        uniforms.uSize.value = Math.max(2.2, h / 809 * 5.4) * renderer.getPixelRatio();
      }
    }
    function shortest(a) { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; }

    function frame() {
      raf = 0;
      if (!state.visible) return;
      var now = performance.now();
      var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      resize();

      if (!state.dragging) {
        if (state.hold > 0) { state.hold -= dt; }
        else if (state.focus >= 0) {
          var target = -anchorDef[state.focus].lng * Math.PI / 180 + 0.18;
          state.rotY += shortest(target - state.rotY) * Math.min(1, dt * 2.4);
        } else if (!RM) {
          state.rotY += 0.09 * dt;
        }
      }
      spin.rotation.y = state.rotY;
      uniforms.uStage.value = state.stage;
      uniforms.uTime.value = now / 1000;
      ringA.rotation.z += dt * 0.05;
      ringB.rotation.z -= dt * 0.035;

      scene.updateMatrixWorld();
      renderer.render(scene, camera);

      for (var i = 0; i < anchors.length; i++) {
        anchors[i].getWorldPosition(v3);
        var back = v3.z < 0.18;
        v3.multiplyScalar(1.02).project(camera);
        var x = (v3.x * 0.5 + 0.5) * state.w;
        var y = (-v3.y * 0.5 + 0.5) * state.h;
        labels[i].style.translate = 'calc(' + x.toFixed(1) + 'px - 50%) calc(' + (y - 20).toFixed(1) + 'px - 50%)';
        labels[i].classList.toggle('is-back', back);
      }
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && state.visible) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }

    // 드래그 회전
    var px = 0;
    canvas.addEventListener('pointerdown', function (e) {
      state.dragging = true; px = e.clientX; canvas.classList.add('is-grabbing');
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!state.dragging) return;
      state.rotY += (e.clientX - px) * 0.005; px = e.clientX;
    });
    function endDrag() { if (!state.dragging) return; state.dragging = false; state.hold = 1.6; canvas.classList.remove('is-grabbing'); }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { state.visible = en[0].isIntersecting; kick(); }).observe(container);
    } else { state.visible = true; kick(); }

    container.classList.add('is-ready');

    return {
      setStage: function (v) { state.stage = v; },
      setFocus: function (i) { state.focus = i; },
      setLabels: function (flag, current) {
        if (state.labels !== flag) { state.labels = flag; labelsWrap.classList.toggle('is-visible', flag); }
        labels.forEach(function (l, i) { l.classList.toggle('is-current', i === current); });
      }
    };
  }

  function processMotion() {
    var process = $('.process');
    var globeEl = $('#globe');
    var intro = $('.process__intro');
    var detail = $('.process__detail');
    var detailItems = $$('.process__detail-inner > *', detail);
    var steps = $$('.process__list li');
    var sphere = createSphere(globeEl);

    if (RM) {
      if (sphere) { sphere.setStage(4); sphere.setLabels(true, -1); }
      return;
    }

    var st = { v: 0 };
    var tl = null, small = null, activeIdx = -1;

    function sync() {
      var idx = st.v < 1.5 ? 0 : (st.v < 2.5 ? 1 : (st.v < 3.5 ? 2 : 3));
      var on = tl.time() > 0.55;
      if (idx !== activeIdx) {
        activeIdx = idx;
        steps.forEach(function (li, i) { li.classList.toggle('is-active', i === idx); });
      }
      if (sphere) {
        sphere.setStage(st.v);
        sphere.setFocus(on ? idx : -1);
        sphere.setLabels(on, idx);
      }
    }

    function init() {
      small = isSmall();
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
      gsap.set([intro, globeEl, detail].concat(detailItems), { clearProps: 'all' });
      st.v = 0; activeIdx = -1;

      gsap.set(intro, { yPercent: -50, y: 0 });
      gsap.set(globeEl, { x: 0, y: 0, xPercent: -50, yPercent: -50 });
      gsap.set(detail, small ? { autoAlpha: 1, yPercent: 100 } : { autoAlpha: 1, xPercent: 100 });
      gsap.set(detailItems, { y: 40, autoAlpha: 0 });

      tl = gsap.timeline({
        onUpdate: sync,
        scrollTrigger: { trigger: process, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }
      });

      tl.to(intro, { y: -40, autoAlpha: 0, ease: 'sine.in', duration: 0.2 }, 0);
      if (small) {
        tl.to(globeEl, { y: function () { return -(detail.offsetHeight * 0.46); }, scale: 0.78, ease: 'power2.inOut', duration: 0.55 }, 0)
          .to(detail, { yPercent: 0, ease: 'power3.out', duration: 0.5 }, 0.15);
      } else {
        tl.to(globeEl, { x: function () { return -(detail.offsetWidth / 2); }, ease: 'power2.inOut', duration: 0.55 }, 0)
          .to(detail, { xPercent: 0, ease: 'power3.out', duration: 0.5 }, 0.15);
      }
      tl.to(detailItems, { y: 0, autoAlpha: 1, force3D: true, ease: 'sine.out', stagger: 0.06, duration: 0.25 }, 0.3)
        .to(st, { v: 1, ease: 'none', duration: 0.4 }, 0.2)
        .to(st, { v: 2, ease: 'none', duration: 0.3 }, 1.0)
        .to(st, { v: 3, ease: 'none', duration: 0.3 }, 1.65)
        .to(st, { v: 4, ease: 'none', duration: 0.3 }, 2.3)
        .to({}, { duration: 0.5 }, 2.6);
      sync();
    }

    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { if (isSmall() !== small) { init(); ScrollTrigger.refresh(); } }, 150);
    });
    init();
  }

  /* ---------------------------------------------------------
   * SECURITY: 가로로 천천히 흐르는 카드, 끌어서 넘기기
   * --------------------------------------------------------- */
  function securitySlider() {
    var wrap = $('.security__horizontal');
    var list = $('.security__list');
    if (RM) return;

    var x = 0, max = 0, vx = 0, auto = true, inView = false, dragging = false;
    var startX = 0, startPos = 0, lastX = 0, lastT = 0, moved = 0, raf = 0, prev = 0, resumeTimer = 0;

    function measure() { max = Math.max(0, list.scrollWidth - wrap.clientWidth); x = clamp(x, -max, 0); }
    function apply() { list.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }
    function tick(now) {
      raf = 0;
      if (!inView) return;
      var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      if (!dragging) {
        if (Math.abs(vx) > 8) { x += vx * dt; vx *= Math.pow(0.04, dt); }
        else { vx = 0; if (auto) x -= (window.innerWidth <= 540 ? 55 : 90) * dt; }
      }
      if (x < -max) { x = -max; vx = 0; }
      if (x > 0) { x = 0; vx = 0; }
      apply();
      raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && inView) { prev = performance.now(); raf = requestAnimationFrame(tick); } }

    wrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; auto = false; moved = 0; vx = 0;
      startX = lastX = e.clientX; startPos = x; lastT = performance.now();
      clearTimeout(resumeTimer);
      wrap.classList.add('is-dragging');
      try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now();
      var dx = e.clientX - lastX;
      moved += Math.abs(dx);
      x = clamp(startPos + (e.clientX - startX), -max - 60, 60);
      if (now > lastT) vx = 0.7 * (dx / ((now - lastT) / 1000)) + 0.3 * vx;
      lastX = e.clientX; lastT = now;
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      wrap.classList.remove('is-dragging');
      vx = clamp(vx, -4200, 4200);
      resumeTimer = setTimeout(function () { auto = true; }, 2200);
    }
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('lostpointercapture', end);
    wrap.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    wrap.addEventListener('dragstart', function (e) { e.preventDefault(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; kick(); }, { threshold: 0.15 }).observe(wrap);
    } else { inView = true; kick(); }
    window.addEventListener('resize', measure);
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    gsap.from('.security__title, .security__lead', {
      y: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
      scrollTrigger: { trigger: '.security__head', start: 'top 85%', once: true }
    });
    gsap.from($$('.card', list), {
      x: 140, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.07,
      scrollTrigger: { trigger: wrap, start: 'top 88%', once: true }
    });
  }

  /* ---------------------------------------------------------
   * PARTNERSHIP: 다리 선 그리기 + 문구 등장 + 버튼 자석
   * --------------------------------------------------------- */
  function partnerMotion() {
    if (RM) return;
    var section = $('.partner');
    var paths = $$('.pb', section);
    paths.forEach(function (p) {
      var len = Math.ceil(p.getTotalLength()) + 2;
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
    });
    var tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 5%', scrub: 0.6 } });
    tl.to($$('.pb--deck', section), { strokeDashoffset: 0, ease: 'none', duration: 0.5 }, 0)
      .to($$('.pb--tower', section), { strokeDashoffset: 0, ease: 'none', duration: 0.35 }, 0.1)
      .to($$('.pb--cable', section), { strokeDashoffset: 0, ease: 'none', duration: 0.6 }, 0.25)
      .to($$('.pb--h', section), { strokeDashoffset: 0, ease: 'none', duration: 0.3, stagger: { amount: 0.35, from: 'center' } }, 0.45);

    gsap.from($$('.partner__title .pl i', section), {
      yPercent: 108, duration: 1.15, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: '.partner__title', start: 'top 84%', once: true }
    });
    gsap.from($$('.partner .eyebrow, .partner__desc, .partner__cta'), {
      y: 36, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: '.partner__title', start: 'top 78%', once: true }
    });

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      $$('[data-magnet]').forEach(function (btn) {
        var qx = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
        var qy = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
        btn.addEventListener('mousemove', function (e) {
          var r = btn.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.22);
          qy((e.clientY - (r.top + r.height / 2)) * 0.3);
        });
        btn.addEventListener('mouseleave', function () { qx(0); qy(0); });
      });
    }
  }

  /* ---------------------------------------------------------
   * 커스텀 커서 (카드 영역에서 drag 원이 따라옴)
   * --------------------------------------------------------- */
  function customCursor() {
    var cursor = $('#cursor');
    if (RM || !cursor || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var qx = gsap.quickTo(cursor, 'x', { duration: 0.55, ease: 'power3.out' });
    var qy = gsap.quickTo(cursor, 'y', { duration: 0.55, ease: 'power3.out' });
    document.addEventListener('mousemove', function (e) { qx(e.clientX); qy(e.clientY); }, { passive: true });
    document.addEventListener('mouseover', function (e) { if (e.target.closest('[data-cursor]')) cursor.classList.add('is-on'); });
    document.addEventListener('mouseout', function (e) {
      var from = e.target.closest('[data-cursor]');
      if (from && !(e.relatedTarget && from.contains(e.relatedTarget))) cursor.classList.remove('is-on');
    });
    document.addEventListener('pointerdown', function () { cursor.classList.add('is-press'); });
    document.addEventListener('pointerup', function () { cursor.classList.remove('is-press'); });
  }

  /* ---------------------------------------------------------
   * 실행
   * --------------------------------------------------------- */
  smoothScroll();
  header();
  navigation();
  visualTitles();
  var layers = shaderLayers();
  heroMotion();
  creedMotion();
  sectorMotion(layers);
  processMotion();
  securitySlider();
  partnerMotion();
  customCursor();

  if (hasGsap) {
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
