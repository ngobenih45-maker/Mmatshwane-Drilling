(function () {
  'use strict';
  var PHONE = '27825347332';

  /* Paste REAL Google reviews here (copied from the business's Google profile). Example:
     { name: 'Customer name', stars: 5, text: 'Their exact words' }, */
  var GOOGLE_REVIEWS = [];

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var wa = function (msg) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rand = function (n) { return Math.random() * n; };

  /* Prices: December special until 31 December 2026 (South African time), then the standard list */
  var special = Date.now() < new Date('2027-01-01T00:00:00+02:00').getTime();
  var PRICES = special
    ? { 30: 17000, 40: 23900, 50: 29500, 60: 32000, 70: 41700, 80: 50900, 90: 55000, 100: 62700 }
    : { 30: 18800, 40: 23900, 50: 29500, 60: 35100, 70: 41700, 80: 50900, 90: 57350, 100: 62700 };
  var rand_ = function (n) { return 'R' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  $$('[data-special]').forEach(function (e) { e.hidden = !special; });
  $$('[data-standard]').forEach(function (e) { e.hidden = special; });

  /* Menu */
  var burger = $('.burger'), nav = $('nav');
  if (burger) burger.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  /* Scroll progress and reveals */
  var bar = $('.progress');
  addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  }, { passive: true });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    $$('.reveal').forEach(function (e) { io.observe(e); });
  } else $$('.reveal').forEach(function (e) { e.classList.add('in'); });

  /* Hero water spray */
  var hc = $('.hero canvas');
  if (hc && !still) {
    var x = hc.getContext('2d'), W, H, drops = [], seen = true;
    var size = function () { W = hc.width = hc.offsetWidth; H = hc.height = hc.offsetHeight; };
    size(); addEventListener('resize', size);
    var spawn = function (d) {
      d.x = W * 0.8 + rand(30) - 15; d.y = H + 5; d.vx = rand(4) - 2;
      d.vy = -(rand(0.45) + 0.55) * Math.sqrt(H * 0.3); d.r = rand(2.4) + 0.8; return d;
    };
    for (var i = 0; i < (innerWidth < 700 ? 70 : 170); i++) { var d = spawn({}); d.y = H + rand(H); drops.push(d); }
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(hc);
    (function spray() {
      requestAnimationFrame(spray);
      if (!seen) return;
      x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(190,230,255,.7)';
      drops.forEach(function (d) {
        d.x += d.vx; d.y += d.vy; d.vy += 0.14;
        if (d.y > H + 20 && d.vy > 0) spawn(d);
        x.beginPath(); x.arc(d.x, d.y, d.r, 0, 6.3); x.fill();
      });
    })();
  }

  /* Depth selector (works with or without 3D) */
  var range = $('#depth'), target = range ? +range.value : 60, rig = null;
  function pick() {
    target = +range.value;
    $('#depthNow').textContent = target + ' m';
    $('#priceNow').textContent = rand_(PRICES[target]);
    $('#tankNote').hidden = !(special && target >= 50);
    $('#depthQuote').href = wa('Hello Mmatshwane Drilling, I would like a quote for a ' + target +
      ' m borehole package (website price ' + rand_(PRICES[target]) + '). My area is:');
    if (rig) rig.restart();
  }
  if (range) { range.addEventListener('input', pick); }

  /* 3D borehole */
  var stage = $('#stage');
  if (stage && window.THREE) {
    try { rig = build3D(stage); } catch (err) { rig = null; }
  }
  if (stage && !rig) {
    stage.innerHTML = '<img src="img/operator-drilling.jpg" alt="Drilling in progress" style="width:100%;height:100%;object-fit:cover">';
  }
  if (range) pick();

  function build3D(el) {
    var T = THREE, renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    el.insertBefore(renderer.domElement, el.firstChild);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 100), world = new T.Group();
    scene.add(world);
    scene.add(new T.HemisphereLight(0xffffff, 0x54402f, 0.95));
    var sun = new T.DirectionalLight(0xffffff, 0.55); sun.position.set(4, 8, 6); scene.add(sun);

    var mat = function (c, o) { var p = { color: c }; if (o) { p.transparent = true; p.opacity = o; } return new T.MeshLambertMaterial(p); };
    function add(geo, m, px, py, pz, parent) { var o = new T.Mesh(geo, m); o.position.set(px, py, pz); (parent || world).add(o); return o; }
    var box = function (w, h, d, c, px, py, pz, p) { return add(new T.BoxGeometry(w, h, d), mat(c), px, py, pz, p); };
    var cyl = function (r, h, c, px, py, pz, p) { return add(new T.CylinderGeometry(r, r, h, 20), mat(c), px, py, pz, p); };

    /* cut-away earth: the front face is the cross section */
    var M = 0.055, layers = [[0, 8, 0x9c3d1c], [8, 25, 0xb8733d], [25, 50, 0x8d7a68], [50, 80, 0x5f5a5a], [80, 108, 0x2f6fb4]];
    layers.forEach(function (l) {
      var h = (l[1] - l[0]) * M, cy = -(l[0] * M) - h / 2;
      box(6, h, 2, l[2], 0, cy, -1);
      for (var i = 0; i < 38; i++) {
        var s = add(new T.DodecahedronGeometry(rand(0.07) + 0.02), mat(l[0] === 80 ? 0x8fd0ff : 0xd9c2a3, 0.55), rand(5.8) - 2.9, cy + rand(h) - h / 2, 0.01);
        s.scale.z = 0.25; if (Math.abs(s.position.x) < 0.35) s.position.x += 0.7;
      }
    });
    box(6.05, 0.06, 2.05, 0xc0552c, 0, 0.03, -1);

    /* truck, mast, tank, trees */
    var truck = new T.Group(); world.add(truck);
    box(2.3, 0.14, 0.8, 0x33394a, -1.15, 0.38, -0.7, truck);
    box(0.62, 0.68, 0.82, 0xffffff, -2.05, 0.77, -0.7, truck);
    box(0.4, 0.26, 0.84, 0x17336f, -2.17, 0.92, -0.7, truck);
    box(0.64, 0.12, 0.84, 0x1247b5, -2.05, 0.6, -0.7, truck);
    box(0.66, 0.06, 0.85, 0x2b9df0, -2.05, 0.71, -0.7, truck);
    box(0.85, 0.42, 0.66, 0xd12a2a, -1.15, 0.67, -0.7, truck);
    var beacon = cyl(0.07, 0.1, 0xffb000, -2.05, 1.17, -0.7, truck);
    [-2.05, -0.75, -0.3].forEach(function (wx) {
      [-0.26, -1.14].forEach(function (wz) { cyl(0.24, 0.16, 0x151515, wx, 0.24, wz, truck).rotation.x = Math.PI / 2; });
    });
    [-0.17, 0.17].forEach(function (mx) { box(0.07, 3.3, 0.07, 0x59627a, mx, 1.9, -0.28); });
    for (var r = 0; r < 9; r++) box(0.34, 0.04, 0.04, 0x59627a, 0, 0.6 + r * 0.34, -0.28);
    box(0.5, 0.14, 0.4, 0x1247b5, 0, 3.55, -0.2);
    var head = box(0.34, 0.22, 0.34, 0xffb000, 0, 2.6, -0.02);

    var tank = new T.Group(); tank.position.set(1.95, 0, -0.9); world.add(tank);
    cyl(0.52, 1.15, 0x1f6b4a, 0, 0.62, 0, tank); cyl(0.3, 0.12, 0x1f6b4a, 0, 1.25, 0, tank);
    [0.35, 0.65, 0.95].forEach(function (y) { cyl(0.545, 0.05, 0x175239, 0, y, 0, tank); });
    [[2.7, -1.7], [-2.6, -1.75], [1.0, -1.8]].forEach(function (p) {
      cyl(0.05, 0.4, 0x6b4a2b, p[0], 0.2, p[1]);
      add(new T.SphereGeometry(0.26, 10, 8), mat(0x3f7a35), p[0], 0.55, p[1]);
    });

    /* borehole, casing, drill string, water, pump */
    var unit = function (rad, c, z, o) { return add(new T.CylinderGeometry(rad, rad, 1, 20), mat(c, o), 0, 0, z); };
    var hole = unit(0.2, 0x1d130d, 0.02), casing = unit(0.16, 0x58b7ff, 0.1, 0.45), water = unit(0.11, 0x1e8fff, 0.11, 0.9);
    var drill = unit(0.07, 0xd9dde6, 0.14), bit = add(new T.ConeGeometry(0.17, 0.3, 7), mat(0xffb000), 0, 0, 0.14);
    bit.rotation.x = Math.PI;
    var pump = cyl(0.085, 0.45, 0xf2f4f8, 0, 0, 0.16);
    var pipe = new T.Group(); world.add(pipe);
    box(1.95, 0.07, 0.07, 0x1247b5, 0.97, 1.45, 0.14, pipe);
    box(0.07, 0.07, 1.05, 0x1247b5, 1.95, 1.45, -0.38, pipe);
    var riser = unit(0.035, 0x1247b5, 0.16);

    var N = 220, pos = new Float32Array(N * 3), vel = [];
    for (var i = 0; i < N; i++) vel.push({ x: 0, y: -9, z: 0 });
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    var spray = new T.Points(pg, new T.PointsMaterial({ color: 0x1e90ff, size: 0.09 })); world.add(spray);

    var depth = 0, phase = 0, clock = 0, last = 0;
    var yaw = -0.35, pitch = 0.12, dist = 1, drag = null, visible = false, touched = false;
    var span = function (m, top, bottom) { var h = Math.max(top - bottom, 0.001); m.scale.y = h; m.position.y = bottom + h / 2; };
    var readout = $('#drilled'), status = $('#status');

    function frame(t) {
      requestAnimationFrame(frame);
      var dt = Math.min((t - last) / 1000 || 0, 0.05); last = t;
      if (!visible) return;
      if (phase === 0) { depth = Math.min(target, depth + dt * (still ? 1000 : 16)); if (depth >= target) { phase = 1; clock = 0; } }
      else clock += dt;
      var y = -depth * M, done = phase === 1;
      span(hole, 0, y); span(casing, 0.18, y);
      drill.visible = bit.visible = head.visible = !done || clock < 1.4;
      var lift = done ? Math.min(clock / 1.4, 1) : 0;
      var tip = y * (1 - lift) + 0.2 * lift;
      bit.position.y = tip + 0.12; if (!done && !still) bit.rotation.y += dt * 14;
      head.position.y = 2.6 - (done ? 0 : (depth % 12) / 12 * 1.5);
      span(drill, head.position.y, tip + 0.2);
      var fill = done ? Math.min(Math.max(clock - 1.2, 0) / 1.5, 1) : 0;
      water.visible = fill > 0; span(water, y + (depth * M) * 0.8 * fill, y);
      var pumping = done && clock > 2.6;
      pump.visible = riser.visible = pipe.visible = pumping;
      pump.position.y = y + 0.45; span(riser, 1.45, y + 0.6);
      var gush = done && clock > 1.4 && clock < 5;
      for (var i = 0; i < N; i++) {
        var v = vel[i], j = i * 3;
        v.y -= 4.5 * dt; pos[j] += v.x * dt; pos[j + 1] += v.y * dt; pos[j + 2] += v.z * dt;
        if (pos[j + 1] < 0 || v.y === -9) {
          if (gush && Math.random() < 0.12) { pos[j] = 0; pos[j + 1] = 0.25; pos[j + 2] = 0.14; v.x = rand(1.6) - 0.8; v.y = 2.4 + rand(2); v.z = rand(1) - 0.4; }
          else { pos[j + 1] = -99; v.y = 0; }
        }
      }
      pg.attributes.position.needsUpdate = true;
      beacon.scale.setScalar(1 + (still ? 0 : Math.abs(Math.sin(t / 260)) * 0.35));
      readout.textContent = Math.round(depth) + ' m';
      status.textContent = !done ? 'Drilling' : clock < 1.4 ? 'Casing in place' : clock < 2.6 ? 'Water rising' : 'Pumping to your tank';
      if (!touched && !still) yaw = -0.35 + Math.sin(t / 4000) * 0.25;
      world.rotation.y = yaw; world.rotation.x = 0;
      var R = fit * dist;
      cam.position.set(0, -1 + Math.sin(pitch) * R, Math.cos(pitch) * R); cam.lookAt(0, -1, 0);
      renderer.render(scene, cam);
    }

    var fit = 16;
    function size() {
      var w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
      var t = Math.tan(cam.fov * Math.PI / 360);
      fit = Math.max(5.1 / t, 3.4 / (t * cam.aspect)) + 0.6;
    }
    size(); addEventListener('resize', size);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.15 }).observe(el);

    el.addEventListener('pointerdown', function (e) {
      if (e.target.tagName === 'BUTTON') return;
      drag = { x: e.clientX, y: e.clientY }; touched = true; el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      yaw = Math.max(-1.2, Math.min(1.2, yaw + (e.clientX - drag.x) * 0.008));
      pitch = Math.max(-0.1, Math.min(0.7, pitch + (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY };
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { drag = null; }); });
    $$('[data-zoom]', el).forEach(function (b) {
      b.addEventListener('click', function () { touched = true; dist = Math.max(0.55, Math.min(1.3, dist + (+b.dataset.zoom))); });
    });
    requestAnimationFrame(frame);
    var api = { restart: function () { depth = 0; phase = 0; } };
    var again = $('#again'); if (again) again.addEventListener('click', api.restart);
    return api;
  }

  /* Lightbox */
  var opener = null, lb = null;
  function close() { if (lb) { lb.remove(); lb = null; opener.focus(); } }
  $$('.zoomable').forEach(function (b) {
    b.addEventListener('click', function () {
      opener = b; var img = $('img', b);
      lb = document.createElement('div'); lb.className = 'lightbox';
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', img.alt);
      var big = document.createElement('img'); big.src = img.src; big.alt = img.alt;
      var x = document.createElement('button'); x.className = 'btn amber'; x.textContent = 'Close';
      lb.appendChild(big); lb.appendChild(x); lb.addEventListener('click', close);
      document.body.appendChild(lb); x.focus();
    });
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* Gallery 3D tilt (mouse only) */
  if (!still && window.matchMedia('(hover: hover)').matches) $$('.gallery figure').forEach(function (f) {
    f.addEventListener('pointermove', function (e) {
      var r = f.getBoundingClientRect();
      f.style.transform = 'rotateY(' + ((e.clientX - r.left) / r.width - 0.5) * 10 + 'deg) rotateX(' + (0.5 - (e.clientY - r.top) / r.height) * 10 + 'deg)';
    });
    f.addEventListener('pointerleave', function () { f.style.transform = ''; });
  });

  /* Reviews */
  var list = $('#reviewList');
  if (list && GOOGLE_REVIEWS.length) {
    GOOGLE_REVIEWS.forEach(function (r) {
      var q = document.createElement('blockquote'), p = document.createElement('p'), c = document.createElement('strong');
      p.textContent = r.text; c.textContent = r.name + ', ' + r.stars + ' out of 5 on Google';
      q.appendChild(p); q.appendChild(c); list.appendChild(q);
    });
    var none = $('#noReviews'); if (none) none.hidden = true;
  }

  /* Facebook page plugin sized to the screen */
  var fb = $('#fb');
  if (fb) {
    var w = Math.max(180, Math.min(500, Math.floor(fb.clientWidth)));
    fb.innerHTML = '<iframe title="Mmatshwane Drilling on Facebook" loading="lazy" width="' + w + '" height="500" allow="encrypted-media" src="https://www.facebook.com/plugins/page.php?href=' +
      encodeURIComponent('https://www.facebook.com/p/Mmatshwane-Drilling-61563759246619/') + '&tabs=timeline&width=' + w + '&height=500&small_header=false&adapt_container_width=true"></iframe>';
  }

  /* Contact form: opens WhatsApp or email with the details filled in */
  var form = $('#quote');
  if (form) {
    var q = new URLSearchParams(location.search).get('service');
    if (q) form.service.value = q;
    var compose = function () {
      return 'Hello Mmatshwane Drilling,\nName: ' + form.fullname.value + '\nArea: ' + form.area.value +
        '\nService: ' + form.service.value + '\nDetails: ' + (form.details.value || 'None');
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); location.href = wa(compose()); });
    $('#byEmail').addEventListener('click', function () {
      if (!form.reportValidity()) return;
      location.href = 'mailto:mmatshwanegroupsa@gmail.com?subject=' + encodeURIComponent('Website enquiry: ' + form.service.value) + '&body=' + encodeURIComponent(compose());
    });
  }
})();
