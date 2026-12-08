/* 11 GUI 내부 인터랙션 컨트롤러
   · 모든 GUI 요소는 Figma 에서 재구현한 HTML/CSS/SVG(data-* 훅)를 직접 제어 — 이미지 위 덧씌우기 없음
   · 화면(단계)이 활성화되고 섹션이 실제로 보일 때 해당 화면의 시퀀스를 시작 (중복 실행 없음)
   · 관련 요소는 하나의 값(속도 v · 진행값 s)을 공유: 숫자 · 원형 게이지 · 막대 · 경로 · 방향키 · 진행률 · 카드
   · requestAnimationFrame 루프 1개, 섹션이 화면 밖이면 정지 */
window.RANGEYE.register('gui-live', function (section, R) {
  'use strict';
  var g = R.sections.gui && R.sections.gui.api;
  if (!g || !g.screens) return {};
  var root = document.querySelector('[data-section="gui"]');
  var screens = g.screens;
  var $ = function (el, sel) { return el ? el.querySelector(sel) : null; };
  var $$ = function (el, sel) { return el ? Array.prototype.slice.call(el.querySelectorAll(sel)) : []; };
  var byN = function (el, id) { return $(el, '[data-n="' + id + '"]'); };
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var ease = function (x) { x = clamp(x, 0, 1); return 0.5 - 0.5 * Math.cos(Math.PI * x); };   // 부드러운 가감속
  var lerp = function (a, b, k) { return a + (b - a) * k; };

  /* ---------- 화면 이동 (홈 카드 · 하단 탭 · 열화상 카드) ---------- */
  $$(root, '[data-go]').forEach(function (el) {
    var go = function () { g.scrollToStep(el.getAttribute('data-go')); };
    el.addEventListener('click', go);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // 검수용 정지 화면 (?static=1): Figma 비교 시 인터랙션 초기 상태를 적용하지 않음
  if (/[?&]static=1/.test(location.search)) return {};

  /* ---------- SVG 경로(M/C/L) → 길이 기준 샘플 (방향키 이동·회전, 경로 분할에 공용) ---------- */
  function Poly(d) {
    var nums = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi).map(Number), cmds = d.match(/[MCL]/gi), pts = [], i = 0, x = 0, y = 0;
    cmds.forEach(function (c) {
      c = c.toUpperCase();
      if (c === 'M') { x = nums[i++]; y = nums[i++]; pts.push([x, y]); }
      else if (c === 'L') { x = nums[i++]; y = nums[i++]; pts.push([x, y]); }
      else {
        var x1 = nums[i++], y1 = nums[i++], x2 = nums[i++], y2 = nums[i++], x3 = nums[i++], y3 = nums[i++];
        for (var k = 1; k <= 48; k++) {
          var t = k / 48, u = 1 - t;
          pts.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
                    u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
        }
        x = x3; y = y3;
      }
    });
    var acc = [0];
    for (var j = 1; j < pts.length; j++) acc.push(acc[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    var L = acc[acc.length - 1];
    function pointAt(s) {
      s = clamp(s, 0, L);
      var lo = 0, hi = acc.length - 1;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (acc[m] < s) lo = m; else hi = m; }
      var k = (s - acc[lo]) / ((acc[hi] - acc[lo]) || 1);
      return [lerp(pts[lo][0], pts[hi][0], k), lerp(pts[lo][1], pts[hi][1], k)];
    }
    return {
      L: L,
      at: pointAt,
      angle: function (s) {   // 진행 방향 각도(라디안) — 앞뒤 4px 차분으로 꺾이는 구간에서도 매끄럽게
        var a = pointAt(s - 4), b = pointAt(s + 4);
        return Math.atan2(b[1] - a[1], b[0] - a[0]);
      },
      nearest: function (p) {  // 점 p 에 가장 가까운 경로 위치(길이)
        var best = 0, bd = Infinity;
        for (var j = 0; j < pts.length; j++) {
          var dd = (pts[j][0] - p[0]) * (pts[j][0] - p[0]) + (pts[j][1] - p[1]) * (pts[j][1] - p[1]);
          if (dd < bd) { bd = dd; best = j; }
        }
        return acc[best];
      }
    };
  }
  // 경로의 [s, L] 구간만 보이게 (앞으로 갈 경로)
  function showAhead(path, len, s) {
    path.style.strokeDasharray = (len + 2) + ' ' + (len + 2);
    path.style.strokeDashoffset = -clamp(s, 0, len + 1);
  }
  // 경로의 [0, s] 구간만 보이게 (지나온 경로)
  function showDone(path, len, s) {
    path.style.strokeDasharray = clamp(s, 0, len) + ' ' + (len + 2);
    path.style.strokeDashoffset = 0;
  }
  function unwrap(a, ref) { while (a - ref > Math.PI) a -= 2 * Math.PI; while (a - ref < -Math.PI) a += 2 * Math.PI; return a; }

  /* =========================================================
     클러스터 컴포넌트 (01 · 05 공용)
     하나의 차량 상태 {v 속도, rpm, bat 배터리, dist 동물 거리} → 숫자 · 원형 게이지 · 좌우 막대 · 카드
     ========================================================= */
  var GAUGE_MAX = 58;                                   // Figma 원호 전체 = 58 km/h 상태의 게이지
  var BAT = { bottom: 940.001, h: 649.728, at: 78 };    // 배터리 막대: 하단 고정, 78% = Figma 높이(최대)
  var RPM = { bottom: 940, h: 304, at: 4.5 };           // RPM 막대: 하단 고정, 4.5 = Figma 높이(최대)
  function Cluster(el) {
    var c = {
      el: el,
      speed: $(el, '[data-cl-speed]'),
      gauge: $(el, '[data-cl-gauge]'),
      batBar: $(el, '[data-cl-battery-bar]'),
      rpmBar: $(el, '[data-cl-rpm-bar]'),
      bat: $(el, '[data-cl-battery]'),
      range: $(el, '[data-cl-range]'),
      rpm: $(el, '[data-cl-rpm]'),
      nav: $(el, '.cl-card--nav'),
      wild: $(el, '.cl-card--wild'),
      dist: $(el, '[data-cl-animal-dist]'),
      last: {}
    };
    c.gaugeL = c.gauge.getTotalLength();
    el.classList.add('is-live');
    c.render = function (st) {
      var L = c.gaugeL, v = clamp(st.v, 0, GAUGE_MAX), sv = L * v / GAUGE_MAX, last = c.last;
      var vi = Math.round(v);
      if (last.vi !== vi) { c.speed.textContent = vi; last.vi = vi; }
      // 원호: 0 km/h 끝(좌하단)에서 위쪽으로 차오름 — 숫자와 같은 v 사용
      c.gauge.style.strokeDasharray = sv + ' ' + (L + 2);
      c.gauge.style.strokeDashoffset = sv - L;
      c.gauge.style.opacity = v < 0.4 ? 0 : 1;
      // 배터리 막대 · 수치
      var bh = BAT.h * clamp(st.bat, 0, BAT.at) / BAT.at;
      c.batBar.style.height = bh + 'px'; c.batBar.style.top = (BAT.bottom - bh) + 'px';
      var bi = Math.round(st.bat);
      if (last.bi !== bi) { c.bat.textContent = bi; c.range.textContent = Math.round(520 * bi / 78); last.bi = bi; }
      // RPM 막대 · 수치
      var r = clamp(st.rpm, 0, RPM.at), rh = RPM.h * r / RPM.at;
      c.rpmBar.style.height = rh + 'px'; c.rpmBar.style.top = (RPM.bottom - rh) + 'px';
      var rt = r.toFixed(1);
      if (last.rt !== rt) { c.rpm.textContent = rt; last.rt = rt; }
      // 카드 (Fade-in 은 CSS transition)
      c.nav.classList.toggle('is-in', !!st.nav);
      c.wild.classList.toggle('is-in', !!st.wild);
      var di = Math.max(0, Math.round(st.dist));
      if (last.di !== di) { c.dist.textContent = di; last.di = di; }
    };
    return c;
  }
  // 차량 모델: 속도 → RPM (공회전 0.8, 58 km/h = 4.5, 가속 시 상승 · 감속 시 하강), 1차 지연으로 부드럽게
  function Car() {
    return { v: 0, pv: 0, rpm: 0.8, bat: 78, dist: 80, nav: false, wild: false,
      step: function (v, dt) {
        var a = dt > 0 ? (v - this.pv) / dt : 0;
        this.pv = v; this.v = v;
        var target = clamp(0.8 + 3.7 * v / 58 + 0.035 * a, 0.8, 4.5);
        this.rpm += (target - this.rpm) * (1 - Math.exp(-dt / 0.25));
      } };
  }

  /* ---------- 01 Cluster 시퀀스 ----------
     0.0–1.2s 배터리 0→78 (계기판 기동) · 0.6–3.8s 0→58 km/h 가속
     4.2s 진행방향 카드 · 6.4s 반달가슴곰 80m 카드 → 6.9s 부터 6초 감속 · 정지 (동물과의 거리 감소) */
  var cl01 = Cluster($(screens.cluster, '.cl'));
  var car01 = Car();
  var seq01 = {
    reset: function () { car01 = Car(); car01.bat = 0; this.t = 0; seq01.render(0); },
    tick: function (t, dt) {
      var v = 0;
      if (t < 6.9) v = 58 * ease((t - 0.6) / 3.2);
      else v = 58 * (1 - ease((t - 6.9) / 6));
      car01.step(v, dt);
      car01.bat = 78 * ease(t / 1.2) - ease((t - 8) / 4);         // 주행 중 잔량 1% 소모
      car01.nav = t >= 4.2;
      car01.wild = t >= 6.4;
      if (car01.wild) car01.dist -= v / 3.6 * dt;
      cl01.render(car01);
      return t > 14;   // 완료(정지 상태 유지)
    },
    render: function () { cl01.render(car01); }
  };

  /* ---------- 05 Wildlife 클러스터 (같은 컴포넌트 + 야간 주행 영상 · 감지 박스) ----------
     영상 재생 속도 = 차량 속도 비율 → 감속하면 화면 속 주행도 느려짐. 영상 끝에서 다음 주행 구간으로 반복 */
  var el05 = $(screens['wildlife-detect'], '.cl');
  var cl05 = el05 ? Cluster(el05) : null;
  var video = $(el05, '[data-cl-video]');
  var bgv = $(screens.wildlife, '[data-wl-video]');   // 센터페시아 배경 영상: 클러스터 영상과 같은 속도·위치로 재생
  function syncBg(t, rate, play) {
    if (!bgv || bgv.readyState < 2 || bgv.error) return;
    if (Math.abs(bgv.playbackRate - rate) > 0.02) bgv.playbackRate = rate;
    if (t != null && Math.abs(bgv.currentTime - t) > 0.2) { try { bgv.currentTime = t; } catch (e) {} }
    if (play && bgv.paused) { var p = bgv.play(); if (p && p.catch) p.catch(function () {}); }
    if (!play && !bgv.paused) bgv.pause();
  }
  var det = { deer: $(el05, '[data-cl-det="deer"]'), boar: $(el05, '[data-cl-det="boar"]') };
  // 영상 프레임에서 추적한 동물 위치 (0.25초 간격, 2400×1080 클러스터 좌표 = 영상 px × 1.875, y −135)
  var TRACK = {
    deer: [[326.4,191.9,21.8,40.6],[326.2,191.9,21.8,40.6],[324.4,191.9,23.8,40.6],[321.2,186.2,23.8,44.4],[317.5,184.4,24.4,43.8],[313.8,185.0,24.4,45.6],[310.6,186.2,25.0,46.9],[307.5,186.9,26.2,49.4],[303.8,188.8,28.1,53.8],[299.4,190.0,28.8,53.8],[293.8,187.5,33.1,60.0],[292.5,183.1,31.9,68.8],[285.0,181.2,36.2,65.6],[280.0,181.2,37.5,76.2],[273.1,183.1,39.4,81.2],[266.9,180.6,41.9,87.5],[260.0,175.6,44.4,93.1],[252.5,172.5,46.9,99.4],[243.1,170.6,50.0,106.2],[231.2,168.8,53.8,114.4],[216.9,169.4,56.2,126.2]],
    boar: [[440.6,198.1,35.0,27.5],[442.5,200.6,34.4,28.1],[442.5,198.1,38.1,29.4],[445.0,193.1,38.8,30.0],[443.1,190.0,44.4,33.8],[443.8,191.2,44.4,31.9],[445.0,193.8,48.8,35.6],[448.1,195.6,51.2,34.4],[450.0,197.5,53.1,34.4],[451.2,198.1,56.2,33.8],[453.1,196.2,60.6,40.6],[456.9,193.8,65.6,41.2],[461.2,192.5,66.2,43.1],[466.2,192.5,68.8,44.4],[471.9,195.0,72.5,43.1],[476.9,193.8,77.5,44.4],[483.8,189.4,81.2,48.1],[490.0,186.9,86.2,51.2],[495.6,185.6,89.4,54.4],[501.9,183.8,98.1,57.5],[510.6,185.6,102.5,61.2]]
  };
  function track(tr, t) {
    var f = clamp(t * 4, 0, tr.length - 1), i = Math.min(tr.length - 2, Math.floor(f)), k = f - i;
    return tr[i].map(function (v, j) { return (v + (tr[i + 1][j] - v) * k) * 3; });
  }
  function placeBox(el, b) {
    var pad = 10;
    el.style.transform = 'translate(' + (b[0] - pad).toFixed(1) + 'px,' + (b[1] - pad).toFixed(1) + 'px)';
    el.style.width = (b[2] + pad * 2).toFixed(1) + 'px';
    el.style.height = (b[3] + pad * 2).toFixed(1) + 'px';
  }
  var car05 = Car();
  var seq05 = {
    vt: 0, cycleT: 0, vStart: 58,
    reset: function () {
      car05 = Car(); car05.v = car05.pv = 58; car05.rpm = 4.5;
      this.vStart = 58; this.newCycle(true);
    },
    newCycle: function (first) {
      this.cycleT = 0; this.vt = 0; this.ending = 0;
      if (!first) this.vStart = car05.v;
      car05.nav = false; car05.wild = false; car05.dist = 80;
      if (video) { try { video.currentTime = 0; } catch (e) {} }
      if (bgv) { try { bgv.currentTime = 0; } catch (e) {} }
      det.deer && det.deer.classList.remove('is-in'); det.boar && det.boar.classList.remove('is-in');
    },
    tick: function (t, dt) {
      if (!cl05) return true;
      var c = this.cycleT += dt, v;
      // 0–1.0s 58 km/h 로 (재)가속 · 1.8s 부터 3초 동안 22 km/h 까지 감속
      if (c < 1.8) v = lerp(this.vStart, 58, ease(c / 1.0));
      else v = lerp(58, 22, ease((c - 1.8) / 3));
      car05.step(v, dt);
      car05.nav = c >= 0.5 && !this.ending;
      car05.wild = c >= 1.5 && !this.ending;
      if (c >= 1.5) car05.dist -= v / 3.6 * dt;
      var on = c >= 0.8 && !this.ending;
      det.deer.classList.toggle('is-in', on); det.boar.classList.toggle('is-in', on);
      // 영상: 속도 비율로 재생, 위치에 맞춰 감지 박스 이동
      var rate = clamp(v / 58, 0.1, 1), dur = 5.0;
      if (video && video.readyState >= 2 && !video.error) {
        if (Math.abs(video.playbackRate - rate) > 0.02) video.playbackRate = rate;
        if (video.paused && !this.ending) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        this.vt = video.currentTime; dur = (video.duration || 5.04) - 0.12;
        syncBg(this.vt, rate, !this.ending);
      } else {
        this.vt += dt * rate;
      }
      placeBox(det.deer, track(TRACK.deer, this.vt));
      placeBox(det.boar, track(TRACK.boar, this.vt));
      // 영상 끝: 카드·박스 Fade-out 후 다음 주행 구간
      if (!this.ending && this.vt >= dur) { this.ending = c; if (video) video.pause(); syncBg(null, rate, false); }
      if (this.ending && c - this.ending > 0.9) this.newCycle(false);
      cl05.render(car05);
      return false;   // 반복
    },
    pause: function () { if (video && !video.paused) video.pause(); if (bgv && !bgv.paused) bgv.pause(); }
  };

  /* =========================================================
     03 Ecology Map — 웨이포인트 1→4 순차 표시 후 내비게이션 진행
     하나의 진행값 s(0→1): 방향키 위치·각도, 지나온 경로(Gray)/남은 경로(#BFF634), 진행률 숫자, 진행률 바
     ========================================================= */
  var home = (function () {
    /* 02 Home 긴급연락망: 클릭 없이 1→4 순서로 선택 카드가 자동 전환 (비선택 = 투명, 선택 = 흰색 10%) */
    var cards = ['613:1774', '613:1791', '613:1803', '613:1814'].map(function (id) { return byN(screens.home, id); }).filter(Boolean);
    if (!cards.length) return null;
    var GAP = 2.2, last = -1;
    function set(k) {
      if (k === last) return; last = k;
      cards.forEach(function (c, i) { c.classList.toggle('is-on', i === k); c.classList.toggle('is-off', i !== k); });
    }
    return {
      gateT: GAP * (cards.length - 1) + 1.4,
      reset: function () { last = -1; set(0); },
      tick: function (t) { set(Math.floor(t / GAP) % cards.length); return false; }
    };
  })();

  var eco = (function () {
    var sc = screens.ecology, svg = $(sc, '[data-eco-route]');
    if (!svg) return null;
    var WP = [['613:2270', '613:2271', '613:2272', '613:2273'], ['613:2276', '613:2277', '613:2278', '613:2279'],
              ['613:2282', '613:2283', '613:2284', '613:2285'], ['613:2288', '613:2289', '613:2290']]
      .map(function (ids) { return ids.map(function (id) { return byN(sc, id); }).filter(Boolean); });
    WP.forEach(function (els) { els.forEach(function (e) { e.style.transition = 'opacity .5s ease'; }); });
    // 방향키가 따라가는 경로 = Figma 경로 선(rp) 1–5 구간 연결 (0 구간은 이미 지나온 구간)
    var segs = $$(svg, 'path[data-k="rp"]').filter(function (p) { return p.getAttribute('data-seg') !== '0'; });
    var d = 'M 394 520 ' + segs.map(function (p) { return p.getAttribute('d').replace(/^M\s*[-\d.]+\s+[-\d.]+\s*/, ''); }).join(' ');
    var route = Poly(d);
    // 남은 경로(Yellow Green) 선 · 글로우: 각 경로를 방향키 위치에서 분할
    var ahead = $$(svg, 'path[data-k="ra"], path[data-k="ga"]').map(function (p) {
      return { el: p, poly: Poly(p.getAttribute('d')) };
    });
    var arrow = $(sc, '[data-eco-arrow]');
    var M0 = [0.9533, 0.3019, -0.3019, 0.9533, 383.83, 516];        // Figma 방향키 변환
    var th0 = Math.atan2(M0[1], M0[0]);
    var P0 = route.at(0), phi0 = route.angle(0);
    var A = (function () {                                         // 방향키 로컬 좌표의 경로 기준점
      var dx = P0[0] - M0[4], dy = P0[1] - M0[5], c = Math.cos(-th0), s = Math.sin(-th0);
      return [c * dx - s * dy, s * dx + c * dy];
    })();
    var follow = [byN(sc, '613:2293'), byN(sc, '613:2294'), $(sc, '[data-eco-label]')].filter(Boolean);
    var pct = $(sc, '[data-eco-pct]'), bar = $(sc, '[data-eco-bar]');
    if (pct) { pct.style.minWidth = pct.style.width; pct.style.width = 'auto'; }
    var lastPct = -1, ang = phi0;
    function setS(s) {
      var D = route.L * s, P = route.at(D);
      ang = unwrap(route.angle(D), ang);
      var th = th0 + (ang - phi0), c = Math.cos(th), si = Math.sin(th);
      var tx = P[0] - (c * A[0] - si * A[1]), ty = P[1] - (si * A[0] + c * A[1]);
      arrow.style.transform = 'matrix(' + c.toFixed(5) + ',' + si.toFixed(5) + ',' + (-si).toFixed(5) + ',' + c.toFixed(5) + ',' + tx.toFixed(2) + ',' + ty.toFixed(2) + ')';
      var ox = (P[0] - P0[0]).toFixed(2), oy = (P[1] - P0[1]).toFixed(2);
      follow.forEach(function (e) { e.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; });
      ahead.forEach(function (a) { showAhead(a.el, a.poly.L, s <= 0 ? 0 : a.poly.nearest(P)); });
      var p = Math.round(60 + 40 * s);
      if (p !== lastPct && pct) { pct.textContent = p + '%'; lastPct = p; }
      if (bar) bar.style.width = (235.2 + 199.8 * s).toFixed(2) + 'px';
    }
    /* 왼쪽 WAYPOINTS 카드 1→4: 지도 웨이포인트가 나타나는 순간 같은 번호의 카드가 Figma 활성 스타일(613:2373)로 전환
       이전 카드 = 완료, 현재 = 진행 중, 이후 = 대기 (Figma 비활성/활성 변형의 크기·폰트·컬러 그대로) */
    var CARD = ['613:2372', '613:2373', '613:2374', '613:2375'].map(function (id) {
      var c = byN(sc, id), I = function (k) { return byN(sc, 'I' + id + ';' + k); };
      if (!c) return null;
      c.setAttribute('data-eco-wp', '');
      var st = I('226:235'); if (st) { st.style.width = 'auto'; }
      return { el: c, inner: I('226:232'), row: I('233:300'), title: I('226:233'), status: st, sub: I('226:234'), dot: I('226:231') };
    }).filter(Boolean);
    var DOT_ON = '<circle cx="7" cy="7" fill="#BFF634" r="7"></circle><circle cx="7" cy="7" r="4.5" stroke="#5CDEA1" stroke-opacity="0.3" stroke-width="5"></circle>';
    var DOT_OFF = '<circle cx="7" cy="7" fill="white" fill-opacity="0.35" r="7"></circle>';
    var counter = byN(sc, '613:2370'); if (counter) counter.style.width = 'auto';
    var lastK = null;
    function setCard(k) {
      if (k === lastK) return; lastK = k;
      CARD.forEach(function (c, i) {
        var on = i === k, cs = c.el.style;
        cs.height = on ? '102px' : '95px'; cs.opacity = on ? '1' : '0.7';
        cs.background = on ? '#064911' : 'rgba(6,73,17,0)';
        cs.borderStyle = 'solid'; cs.borderWidth = on ? '1px' : '0px'; cs.borderColor = on ? 'rgba(107,222,92,0.8)' : 'rgba(107,222,92,0)';
        if (c.inner) c.inner.style.height = on ? '72px' : '67px';
        if (c.row) { c.row.style.width = on ? '371px' : '373px'; c.row.style.height = on ? '39px' : '36px'; }
        if (c.title) { c.title.style.fontSize = on ? '30px' : '28px'; c.title.style.height = on ? '39px' : '36px'; }
        if (c.sub) { c.sub.style.fontSize = on ? '24px' : '22px'; c.sub.style.height = on ? '31px' : '29px'; c.sub.style.width = on ? '371px' : '373px'; }
        if (c.status) { c.status.textContent = i < k ? '완료' : on ? '진행 중' : '대기'; c.status.style.color = on ? '#bff634' : 'rgba(242,245,240,0.5)'; }
        if (c.dot) c.dot.innerHTML = on ? DOT_ON : DOT_OFF;
      });
      if (counter) counter.textContent = Math.max(0, k + 1) + ' / 4';
    }
    /* 1) 지도 웨이포인트 1→4 순차 표시  2) 감시초소 카드 1→4 가 차례로 '진행 중' 이 되고,
       방향키는 활성 카드의 웨이포인트까지 이동 → 도착하면 다음 카드 활성 (진행률·경로 컬러도 같은 이동 거리 사용) */
    var WP_PT = [[512.75, 301.875], [550.25, 201.875], [512.75, 139.375], [594, 65.625]];
    var STOP = WP_PT.map(function (p) { return route.nearest(p) / route.L; });
    STOP[3] = 1;
    var WP_GAP = 0.45, NAV0 = 0.4 + WP_GAP * 3 + 0.7, LEG = 2.6, HOLD = 0.7;
    var END = NAV0 + 4 * (LEG + HOLD);
    return {
      gateT: END + 0.4,
      reset: function () {
        WP.forEach(function (els) { els.forEach(function (e) { e.style.opacity = 0; }); });
        lastK = null; setCard(-1);
        ang = phi0; setS(0);
      },
      tick: function (t) {
        WP.forEach(function (els, i) { var on = t >= 0.4 + WP_GAP * i; els.forEach(function (e) { e.style.opacity = on ? '' : 0; }); });
        if (t < NAV0) { setCard(-1); return false; }
        var k = Math.min(3, Math.floor((t - NAV0) / (LEG + HOLD)));
        var from = k ? STOP[k - 1] : 0, to = STOP[k];
        setCard(k);
        setS(lerp(from, to, ease((t - NAV0 - k * (LEG + HOLD)) / LEG)));
        return t > END;
      }
    };
  })();

  /* =========================================================
     04 Patrol Log — 방향키가 감시초소 A 에서 Figma 경로를 따라 이동
     지나온 구간 = 실선, 남은 구간 = 기존 도트라인. 이동 거리 1/4 마다 구간 기록 카드 1→4 활성화
     ========================================================= */
  var patrol = (function () {
    var sc = screens.patrol, svg = $(sc, '[data-pt-route]');
    if (!svg) return null;
    var done = $(svg, '[data-pt-done]'), amask = $(svg, '[data-pt-amask]');
    var route = Poly(done.getAttribute('d'));
    var car = $(sc, '[data-pt-car]');
    var MK = [258.5, 176];                                          // Figma 마커 중심
    var follow = [$(sc, '[data-pt-halo]'), byN(sc, '654:3977'), $(sc, '[data-pt-label]')].filter(Boolean);
    var rows = $$(sc, '[data-pt-row]').sort(function (a, b) { return a.getAttribute('data-pt-row') - b.getAttribute('data-pt-row'); });
    var ang = route.angle(0);
    function setS(s) {
      var D = route.L * s, P = route.at(D);
      ang = unwrap(route.angle(D), ang);
      car.style.transform = 'translate(' + (P[0] - 10).toFixed(2) + 'px,' + (P[1] - 11).toFixed(2) + 'px) rotate(' + (ang * 180 / Math.PI + 90).toFixed(2) + 'deg)';
      var ox = (P[0] - MK[0]).toFixed(2), oy = (P[1] - MK[1]).toFixed(2);
      follow.forEach(function (e) { e.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; });
      showDone(done, route.L, D);
      showAhead(amask, route.L, D);
    }
    function setRow(k) { rows.forEach(function (r, i) { r.classList.toggle('is-on', i === k); }); }
    // 순찰 시간 · 버튼
    var timer = $(sc, '[data-pt-timer]'), running = true, elapsed = 8142, lastSec = -1;
    $$(sc, '[data-pt-btn]').forEach(function (b) {
      var act = function () {
        var k = b.getAttribute('data-pt-btn');
        if (k === 'start') running = true;
        else if (k === 'pause' || k === 'complete') running = false;
        else if (k === 'save') { try { localStorage.setItem('rangeye-demo-log', String(Math.floor(elapsed))); } catch (e) {} }
      };
      b.addEventListener('click', act);
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
    function clock(dt) {
      if (running) elapsed += dt;
      var s = Math.floor(elapsed);
      if (s !== lastSec && timer) {
        lastSec = s;
        timer.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(function (x) { return String(x).padStart(2, '0'); }).join(':');
      }
    }
    var GO = 0.6, DUR = 12;
    return {
      gateT: GO + DUR + 0.4,
      reset: function () { ang = route.angle(0); setS(0); setRow(-1); },
      tick: function (t, dt) {
        clock(dt);
        var s = ease((t - GO) / DUR);
        setS(s);
        setRow(t < GO ? -1 : Math.min(3, Math.floor(s * 4 + 1e-6)));
        return false;   // 순찰 시간은 계속 진행
      }
    };
  })();

  /* =========================================================
     05 Wildlife 센터 — 개체 활동 추이 그래프 데이터 변화
     곡선 기준점 y 만 천천히 변하고(제어점은 기준점과 함께 이동 → 곡선 형태 유지),
     평균 활동량 · 정상/관리 필요 비율 · BG-07 수치와 포인트·툴팁이 같은 데이터에서 계산됨
     ========================================================= */
  var graph = (function () {
    var sc = screens.wildlife, svg = $(sc, '[data-wl-graph]');
    if (!svg) return null;
    var area = $(svg, '[data-wl-area]'), avg = $(svg, 'path[data-wl-avg]'), need = $(svg, 'path[data-wl-need]');
    function parse(d) {   // M x y (C x1 y1 x2 y2 x y)*
      var n = d.match(/-?\d*\.?\d+/g).map(Number), segs = [];
      for (var i = 2; i + 5 < n.length; i += 6) segs.push(n.slice(i, i + 6));
      return { m: [n[0], n[1]], segs: segs };
    }
    var A = parse(avg.getAttribute('d')), B = parse(need.getAttribute('d'));
    var areaTail = area.getAttribute('d').replace(/^[\s\S]*?(L\s)/, '$1');   // " L 1384 327.878 L 0 327.878 L 0 y Z"
    var N = A.segs.length + 1;
    function build(P, dy) {
      var s = 'M ' + P.m[0] + ' ' + (P.m[1] + dy[0]).toFixed(2);
      P.segs.forEach(function (c, j) {
        s += ' C ' + c[0] + ' ' + (c[1] + dy[j]).toFixed(2) + ' ' + c[2] + ' ' + (c[3] + dy[j + 1]).toFixed(2) + ' ' + c[4] + ' ' + (c[5] + dy[j + 1]).toFixed(2);
      });
      return s;
    }
    var pts = $$(svg, '[data-wl-pt]').map(function (c) {
      var k = c.getAttribute('data-wl-pt').split(':');
      return { el: c, set: k[0], i: +k[1], cy: +c.getAttribute('cy') };
    });
    var tip = $(sc, '[data-wl-tip]'), tipText = $(sc, '[data-wl-tiptext]');
    var nums = { avg: $(sc, '[data-wl-avgnum]'), normal: $(sc, '[data-wl-normal]'), needv: $(sc, '[data-wl-needv]'), low: $(sc, '[data-wl-low]') };
    Object.keys(nums).forEach(function (k) { var e = nums[k]; if (e) { e.style.minWidth = e.style.width; e.style.width = 'auto'; } });
    if (tipText) { tipText.style.minWidth = tipText.style.width; tipText.style.width = 'auto'; }
    if (tip) { tip.style.width = 'auto'; }
    var PH = [], last = {};
    for (var i = 0; i < N; i++) PH.push([i * 1.7 + 0.3, i * 2.9 + 1.1, i * 1.3 + 2.2, i * 2.3 + 0.7]);
    function offsets(t, amp, o) {
      var r = ease(t / 2.5), out = [];
      for (var i = 0; i < N; i++) {
        var p = PH[i];
        out.push(r * amp * (0.62 * Math.sin(t * 0.55 + p[o]) + 0.38 * Math.sin(t * 0.93 + p[o + 1])));
      }
      return out;
    }
    function txt(el, k, v) { if (el && last[k] !== v) { el.textContent = v; last[k] = v; } }

    /* 그리기: 실선 · 도트라인 · 하단 그라데이션 영역을 하나의 클립(같은 x)으로 왼쪽 → 오른쪽 공개,
       데이터 포인트·툴팁은 공개 선이 지나갈 때 순서대로 등장, 평균 활동량은 공개 진행에 맞춰 증가 */
    var NS = 'http://www.w3.org/2000/svg', X0 = 397, GW = 1384;
    var defs = $(svg, 'defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);
    var cp = document.createElementNS(NS, 'clipPath'); cp.setAttribute('id', 'wl-draw'); cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
    var cr = document.createElementNS(NS, 'rect'); /* 클립 좌표 = 곡선 그룹(translate 397) 내부 좌표 */ cr.setAttribute('x', -12); cr.setAttribute('y', -50); cr.setAttribute('height', 700); cr.setAttribute('width', 0);
    cp.appendChild(cr); defs.appendChild(cp);
    [avg.parentNode, need.parentNode].forEach(function (gEl) { if (gEl && gEl !== svg) gEl.setAttribute('clip-path', 'url(#wl-draw)'); });
    pts.forEach(function (p) { p.el.style.transition = 'opacity .4s ease'; p.cx = +p.el.getAttribute('cx'); });
    if (tip) tip.style.transition = 'opacity .4s ease';
    var DRAW0 = 0.3, DRAW = 2.8;
    function reveal(r) {
      var x = X0 + GW * r;
      cr.setAttribute('width', (r >= 1 ? GW + 40 : GW * r + 12).toFixed(1));
      pts.forEach(function (p) { p.el.style.opacity = x >= p.cx ? '' : 0; if (p.set === 'need' && tip) tip.style.opacity = x >= p.cx ? '' : 0; });
    }

    /* 관리 개체 목록: 상태 게이지 4개가 시간차로 차오르고, 카드의 수치(체온·심박)가 게이지와 같은 진행값으로 변화 */
    var BARS = [['613:3005', '613:3006', '613:2921'], ['613:3098', '613:3099', '613:3014'], ['613:3191', '613:3192', '613:3107'], ['613:3284', '613:3285', '613:3200']]
      .map(function (ids) {
        var fill = byN(sc, ids[0]), dark = byN(sc, ids[1]), label = byN(sc, ids[2]);
        if (!fill) return null;
        var w = parseFloat(fill.style.width), text = label ? label.textContent : '', m = text.match(/\d+(?:\.\d+)?/);
        return { fill: fill, dark: dark, w: w, gap: dark ? w - parseFloat(dark.style.left) : 10, label: label, text: text,
                 num: m ? { at: m.index, s: m[0], v: parseFloat(m[0]), dp: (m[0].split('.')[1] || '').length } : null };
      }).filter(Boolean);
    function bars(t) {
      BARS.forEach(function (b, i) {
        var k = ease((t - 0.3 - 0.45 * i) / 1.2), w = b.w * k;
        b.fill.style.width = w.toFixed(1) + 'px';
        if (b.dark) b.dark.style.left = (w - b.gap).toFixed(1) + 'px';
        if (b.num && b.label) txt(b.label, 'bar' + i, b.text.slice(0, b.num.at) + (b.num.v * k).toFixed(b.num.dp) + b.text.slice(b.num.at + b.num.s.length));
      });
    }
    /* 관리 개체 목록 카드: 게이지가 다 찬 뒤 1→4 순서로 활성 카드가 자동 전환 */
    var cards = $$(sc, '.wl-card'), LIST0 = 0.3 + 0.45 * 3 + 1.4, LIST_GAP = 2.5, lastCard = -2;
    function setCard(k) {
      if (k === lastCard) return; lastCard = k;
      sc.classList.toggle('is-auto', k >= 0);
      cards.forEach(function (c, i) { c.classList.toggle('is-on', i === k); });
    }
    /* 빨간 포인트(need:11)·툴팁: 그리기가 끝나면 관리 필요 곡선을 따라 좌우로 천천히 이동 */
    var red = pts.filter(function (p) { return p.set === 'need' && p.i === 11; })[0];
    var BX = 397, BY = 341.86963, TIP_W = 219, CARD_W = 1809, SPEED = 0.55;   // SPEED: 포인트 간격/초
    function bez(a, b, c, d, u) { var v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; }
    function onNeed(pos, dB) {   // pos: 0 … N-1 (포인트 번호 단위)
      var j = Math.min(B.segs.length - 1, Math.floor(pos)), u = pos - j, c = B.segs[j];
      var x0 = j ? B.segs[j - 1][4] : B.m[0], y0 = (j ? B.segs[j - 1][5] : B.m[1]) + dB[j];
      return [BX + bez(x0, c[0], c[2], c[4], u), BY + bez(y0, c[1] + dB[j], c[3] + dB[j + 1], c[5] + dB[j + 1], u)];
    }
    function redPos(tm) {   // 11번에서 출발 → 오른쪽 끝 → 왼쪽(6번) ↔ 반복
      var lo = 6, hi = N - 1, d = tm * SPEED, first = hi - 11;
      if (d < first) return 11 + d;
      var span = hi - lo, k = (d - first) % (2 * span);
      return k < span ? hi - k : lo + (k - span);
    }
    return {
      gateT: LIST0 + LIST_GAP * cards.length,
      reset: function () { lastCard = -2; setCard(-1); this.tick(0); },
      tick: function (t) {
        var r = ease((t - DRAW0) / DRAW), tm = Math.max(0, t - DRAW0 - DRAW);
        setCard(t < LIST0 ? -1 : Math.floor((t - LIST0) / LIST_GAP) % cards.length);
        reveal(r); bars(t);
        var dA = offsets(tm, 9, 0), dB = offsets(tm, 7, 2);
        var a = build(A, dA);
        avg.setAttribute('d', a);
        area.setAttribute('d', a + ' ' + areaTail.replace(/L 0 [-\d.]+ Z$/, 'L 0 ' + (A.m[1] + dA[0]).toFixed(2) + ' Z'));
        need.setAttribute('d', build(B, dB));
        pts.forEach(function (p) { if (p !== red) p.el.setAttribute('cy', (p.cy + (p.set === 'avg' ? dA : dB)[p.i]).toFixed(2)); });
        var mA = dA.reduce(function (x, y) { return x + y; }, 0) / N, mB = dB.reduce(function (x, y) { return x + y; }, 0) / N, b11 = dB[11];
        var rp = red ? onNeed(redPos(tm), dB) : null, drop = Math.round(54 + b11 * 0.8);
        if (rp) {
          red.el.setAttribute('cx', rp[0].toFixed(2)); red.el.setAttribute('cy', rp[1].toFixed(2));
          var tipDx = Math.min(CARD_W - TIP_W - 16, rp[0] - 92) - (red.cx - 92);
          if (tip) tip.style.transform = 'translate(' + tipDx.toFixed(2) + 'px,' + (rp[1] - red.cy).toFixed(2) + 'px)';
          drop = Math.max(12, Math.min(88, Math.round(54 + (rp[1] - red.cy) * 0.6)));
        } else if (tip) tip.style.transform = 'translateY(' + b11.toFixed(2) + 'px)';
        txt(nums.avg, 'avg', String(Math.round((58 - mA * 0.45) * r)));
        txt(nums.normal, 'normal', Math.round(64 - mA * 0.5) + '%');
        txt(nums.needv, 'needv', Math.round(31 - mB * 0.5) + '%');
        txt(nums.low, 'low', Math.round(18 + b11 * 0.6) + '%');
        txt(tipText, 'tip', 'BG-07 활동량 −' + drop + '%');
        return false;
      }
    };
  })();

  /* =========================================================
     실행 관리: 단계 활성화 + 섹션이 보일 때 시작, 한 화면에 시퀀스 1개, 섹션 밖이면 정지
     잠시(1.5초 이상) 다른 단계에 있다가 돌아오면 처음부터 다시 재생
     ========================================================= */
  var SEQ = {
    cluster: [seq01],
    home: home ? [home] : [],
    ecology: eco ? [eco] : [],
    patrol: patrol ? [patrol] : [],
    wildlife: [seq05, graph].filter(Boolean)
  };
  var all = [seq01, home, seq05, eco, patrol, graph].filter(Boolean);
  all.forEach(function (s) { s.state = 'idle'; s.t = 0; });
  // 시작 전 상태: 01 = 정차·카드 숨김, 03 = 웨이포인트 숨김, 04 = 방향키 감시초소 A
  if (!R.reducedMotion) { seq01.reset(); eco && eco.reset(); patrol && patrol.reset(); graph && graph.reset(); }

  var visible = false, step = g.getActive(), leftAt = {};
  /* 02~05: 해당 화면 인터랙션이 한 바퀴 끝나기 전에는 다음 화면 전환 지점 아래로 스크롤 금지.
     한 번 다 본 화면은 다시 막지 않음. 값 = 다음 전환이 시작되는 타임라인 시간(gui.js) */
  var NOGATE = /[?&]nogate=1/.test(location.search);   // 검수용: 대기 없이 바로 스크롤
  var GATE = { home: [home, 3.8], ecology: [eco, 5.5], patrol: [patrol, 7.2], wildlife: [graph, 10] }, seen = {};
  function gate() {
    var gs = GATE[step], s = gs && gs[0];
    if (!g.setGate || NOGATE) return;
    if (!s || seen[step] || !visible || R.reducedMotion) return g.setGate(null);
    if (s.state === 'done' || (s.state === 'run' && s.t >= s.gateT)) { seen[step] = true; return g.setGate(null); }
    g.setGate(gs[1]);
  }
  function activate(name) {
    (SEQ[name] || []).forEach(function (s) {
      var away = leftAt[name] != null ? performance.now() - leftAt[name] : Infinity;
      if (s.state === 'idle' || away > 1500) {
        s.reset(); s.t = 0; s.state = 'run';
      } else if (s.state === 'paused') s.state = 'run';
    });
  }
  g.onChange(function (name, prev) {
    step = name;
    if (prev) leftAt[prev] = performance.now();
    if (prev === 'wildlife') seq05.pause();
    if (visible && !R.reducedMotion) activate(name);
  });
  var io = new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (!visible) seq05.pause();
    else if (!R.reducedMotion) activate(step);
  }, { threshold: 0.35 });
  io.observe(root);

  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    gate();
    if (!visible || R.reducedMotion) return;
    all.forEach(function (s) {
      if (s.state !== 'run') return;
      // 05 영상 시퀀스는 05 단계에서만 진행 (목업 줌 아웃 포함 — 같은 단계 유지)
      if (s === seq05 && step !== 'wildlife') { s.pause(); return; }
      s.t += dt;
      if (s.tick(s.t, dt)) s.state = 'done';
    });
  }
  requestAnimationFrame(frame);

  return { sequences: SEQ, Cluster: Cluster };
});
