/* 1·2번 혼합 시안: 2번에서 가져온 스크롤 연출 + 로고 연출 */
(function () {
  'use strict';
  var doc = document.documentElement;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion=1/.test(location.search);
  var RM = reduce || !hasGsap;
  if (RM) doc.classList.add('rm');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var isSmall = function () { return window.innerWidth <= 860; };
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); }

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
        '  vec3 dim=vec3(.08,.36,.33);',
        '  vec3 blue=vec3(.22,.66,.60);',
        '  vec3 green=vec3(.24,.84,.67);',
        '  vec3 mint=vec3(.66,.98,.84);',
        '  vec3 col=mix(dim,blue,s1);',
        '  float a=mix(.55,.95,s1);',
        '  float size=1.;',
        '  col=mix(col,mix(dim*.75,green,p1),s2);',
        '  a=mix(a,mix(.32,1.,p1),s2);',
        '  col=mix(col,mix(mix(dim*.6,green*.55,p1),mint,p2),s3);',
        '  a=mix(a,mix(mix(.2,.5,p1),1.,p2),s3);',
        '  size+=p2*s3*.55;',
        '  vec3 gc=aGroup<.5?green:(aGroup<1.5?mint:vec3(.85,1.,.96));',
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
        fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-max(dot(normalize(vN),normalize(vV)),0.),2.4); vec3 c=mix(vec3(.004,.05,.045),vec3(.06,.55,.48),f*.85); c+=vec3(.05,.42,.3)*pow(f,5.); gl_FragColor=vec4(c,1.); }'
      })
    );
    scene.add(core);

    // 바깥 궤도 선 (입체감)
    function ring(radius, rx, rz, opacity) {
      var pts = [];
      for (var k = 0; k <= 128; k++) { var a = k / 128 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)); }
      var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x7fdcc8, transparent: true, opacity: opacity }));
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

  /* 첫 화면 문장 교체 */
  function titles() {
    if (reduce) return;
    var t = $$('#titles .titles__t'), p = $$('#pager i'), i = 0;
    p[0].classList.remove('is-on'); void p[0].offsetWidth; p[0].classList.add('is-on');
    setInterval(function () {
      t[i].classList.remove('is-on'); p[i].classList.remove('is-on');
      i = (i + 1) % t.length;
      t[i].classList.add('is-on'); p[i].classList.add('is-on');
    }, 5200);
  }

  /* 로고: 네 사람이 차례로 서고, 스크롤하면 커져 화면을 채운다 */
  function logoZoom() {
    if (RM) return;
    var sec = $('.zoom'), logo = $('.zoom__logo'), people = $$('.zp'), cap = $('.zoom__cap'), fill = $('.zoom__fill'), text = $('.zoom__text');
    gsap.set(people, { opacity: 0, y: 70 });
    gsap.set(cap, { opacity: 0, y: 16 });
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', once: true,
      onEnter: function () {
        gsap.to(people, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.16 });
        gsap.to(cap, { opacity: 1, y: 0, duration: 0.7, delay: 0.75, ease: 'power2.out' });
      }
    });
    var m = { s: 20, dx: 0, dy: 0 };
    function measure() {
      logo.style.transform = 'none';
      var r = logo.getBoundingClientRect(), pin = $('.zoom__pin').getBoundingClientRect();
      var unit = r.width / 1278;
      m.s = Math.hypot(pin.width, pin.height) / 2 / (74 * unit) * 1.12;   /* 가운데 사람 몸통(반지름 약 77)이 화면 대각선을 덮는 배율 */
      m.dx = pin.left + pin.width / 2 - (r.left + r.width * 0.3447);
      m.dy = pin.top + pin.height / 2 - (r.top + r.height * 0.448);
    }
    function render(p) {
      var z = clamp((p - 0.16) / 0.42, 0, 1);
      var s = Math.pow(m.s, z), k = clamp(z / 0.6, 0, 1);
      k = k * k * (3 - 2 * k);
      logo.style.transform = 'translate(' + (m.dx * k).toFixed(2) + 'px,' + (m.dy * k).toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
      logo.style.visibility = z >= 1 ? 'hidden' : 'visible';
      cap.style.visibility = z > 0.06 ? 'hidden' : 'visible';
      fill.style.opacity = z >= 1 ? 1 : 0;
      var t = clamp((p - 0.56) / 0.14, 0, 1);
      text.style.opacity = t;
      text.style.transform = 'translateY(' + ((1 - t) * 50).toFixed(1) + 'px) scale(' + (0.9 + t * 0.1).toFixed(4) + ')';
    }
    var st = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom',
      onRefresh: function (self) { measure(); render(self.progress); },
      onUpdate: function (self) { render(self.progress); }
    });
    measure(); render(st.progress);
  }

  /* 마지막: 로고의 사람들이 화면 폭 전체로 이어져 다리가 된다 */
  function chain() {
    var box = $('#chain'), n = window.innerWidth <= 760 ? 4 : 7, s = '';
    for (var i = 0; i < n; i++) s += '<svg viewBox="0 0 397 482"><use href="#person"/></svg>';
    box.innerHTML = s;
    if (RM) return;
    gsap.from($$('svg', box), { yPercent: 105, ease: 'power2.out', stagger: 0.12, duration: 0.6, scrollTrigger: { trigger: box, start: 'top 98%', end: 'bottom 88%', scrub: 0.5 } });
  }

  if ($('#titles')) titles();
  if ($('.zoom')) logoZoom();
  if ($('#globe')) processMotion();
  if ($('#chain')) chain();

  /* 모바일 메뉴가 열려 있는 동안 헤더 색 */
  new MutationObserver(function () { $('#top').classList.toggle('is-menu', $('#drawer').classList.contains('is-open')); })
    .observe($('#drawer'), { attributes: true, attributeFilter: ['class'] });

  if (hasGsap) {
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
