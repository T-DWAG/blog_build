/* site.js — 全站共用的几个小函数（转义 / 取接口 / 日期） */
window.$esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
};
window.$api = function (path, init) {
  return fetch(window.API_BASE + path, init).then(function (r) { return r.json(); });
};
window.$day = function (a) { return ((a && (a.published_at || a.created_at)) || '').slice(0, 10) || '----------'; };

/* 全站统一挂载交互式像素风 MOSS Canvas 背景（跟随鼠标眼神 + 呼吸 + 眨眼 + 暗空微粒） */
document.addEventListener('DOMContentLoaded', function () {
  /* 左下角外链自动补全 Mail / GitHub 图标 */
  var mailSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.5" y="3" width="13" height="10" rx="1.2"/><path d="M2 3.8L8 8.6L14 3.8"/></svg>';
  var ghSvg = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.2a6.8 6.8 0 0 0-2.15 13.25c.34.06.46-.15.46-.33v-1.16c-1.88.41-2.28-.91-2.28-.91-.31-.78-.75-.99-.75-.99-.62-.42.05-.41.05-.41.68.05 1.04.7 1.04.7.61 1.04 1.6.74 1.99.57.06-.44.24-.74.43-.91-1.5-.17-3.08-.75-3.08-3.34 0-.74.26-1.34.7-1.82-.07-.17-.3-.86.07-1.8 0 0 .57-.18 1.87.7a6.5 6.5 0 0 1 3.4 0c1.3-.88 1.87-.7 1.87-.7.37.94.14 1.63.07 1.8.43.48.7 1.08.7 1.82 0 2.6-1.58 3.17-3.09 3.34.24.21.46.62.46 1.25v1.85c0 .18.12.39.47.33A6.8 6.8 0 0 0 8 1.2Z"/></svg>';
  var extLinks = document.querySelectorAll('.side .ext a');
  for (var k = 0; k < extLinks.length; k++) {
    var a = extLinks[k], href = a.getAttribute('href') || '';
    if (a.querySelector('svg')) continue;
    if (href.indexOf('mailto:') === 0) a.insertAdjacentHTML('afterbegin', mailSvg);
    else if (href.indexOf('github.com') !== -1) a.insertAdjacentHTML('afterbegin', ghSvg);
  }

  document.body.classList.add('has-bg');
  if (document.querySelector('.bg-canvas')) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'bg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ring = [], eye = [];
  for (var y = 0; y < 11; y++) {
    for (var x = 0; x < 11; x++) {
      var d = Math.hypot(x - 5, y - 5);
      if (d <= 1.6) eye.push([x - 5, y - 5]);
      else if (d >= 2.7 && d <= 4.7) ring.push([x, y]);
    }
  }

  var motes = [];
  for (var i = 0; i < 38; i++) {
    var orbital = i < 16;
    motes.push({
      orbital: orbital,
      x: Math.random(),
      y: Math.random(),
      r: orbital ? (6.8 + Math.random() * 7.5) : 0,
      a: Math.random() * Math.PI * 2,
      s: orbital ? (0.00012 + Math.random() * 0.00018) * (i % 2 ? 1 : -1) : (0.35 + Math.random() * 0.85),
      p: Math.random() * Math.PI * 2,
      sz: Math.random() > 0.6 ? 3 : 2
    });
  }

  var w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  var mx = 0, my = 0, tx = 0, ty = 0, hasMouse = false, curX = 0, curY = 0;
  var blinkUntil = 0, nextBlink = performance.now() + 3400;

  function getAnchor() {
    var page = document.querySelector('.page');
    var ai = document.querySelector('.ai');
    var aiVisible = ai && window.getComputedStyle(ai).display !== 'none';
    var rightLimit = aiVisible ? ai.getBoundingClientRect().left : w;
    var pRect = page ? page.getBoundingClientRect() : { right: w * 0.65, top: 48 };
    var rightGutter = rightLimit - pRect.right;

    if (rightGutter >= 190) {
      // 宽屏下，中栏 .page 与右栏之间有完全无遮挡的纵向留白走廊（全站通用）
      var cell = Math.max(13, Math.min(24, Math.floor((rightGutter - 44) / 11)));
      return {
        cx: pRect.right + rightGutter * 0.5,
        cy: Math.max(cell * 6.5, h * 0.42),
        cell: cell
      };
    }

    // 中等/窄屏下，停靠在页头 .head/.hero 右上角留白区（.lede 限宽 34em，右侧恒空）
    var head = document.querySelector('.head, .hero');
    var hTop = head ? head.getBoundingClientRect().top : 48;
    var cellSm = Math.max(12, Math.min(18, Math.round(Math.min(w, h) * 0.022)));
    return {
      cx: Math.min(rightLimit - cellSm * 6, pRect.right - cellSm * 5.5),
      cy: Math.max(cellSm * 6, hTop + cellSm * 5.5),
      cell: cellSm
    };
  }

  window.addEventListener('mousemove', function (e) {
    hasMouse = true;
    curX = e.clientX;
    curY = e.clientY;
    var a = getAnchor();
    var dx = curX - a.cx, dy = curY - a.cy;
    var dist = Math.hypot(dx, dy) || 1;
    var mag = Math.min(1.15, dist / 260);
    tx = (dx / dist) * mag;
    ty = (dy / dist) * mag;
  }, { passive: true });

  window.addEventListener('mouseleave', function () {
    hasMouse = false;
    tx = 0; ty = 0;
  });

  window.addEventListener('mousedown', function () {
    if (!reduce) blinkUntil = performance.now() + 300;
  });

  function draw(now) {
    var a = getAnchor();
    var floatY = reduce ? 0 : Math.sin(now * 0.00075) * 4;
    var floatX = reduce ? 0 : Math.cos(now * 0.00052) * 2.5;
    var cx = a.cx + floatX, cy = a.cy + floatY;
    var cell = a.cell;
    var ox = cx - 5.5 * cell;
    var oy = cy - 5.5 * cell;

    if (!reduce) {
      mx += (tx - mx) * 0.055;
      my += (ty - my) * 0.055;
      if (now >= nextBlink) {
        blinkUntil = now + 300;
        nextBlink = now + 3200 + Math.random() * 1600;
      }
    }

    var breathe = reduce ? 1 : 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(now * 0.00114));
    var blink = 1;
    if (!reduce && now < blinkUntil) {
      var p = (blinkUntil - now) / 300; // 1 -> 0
      var s = Math.sin(p * Math.PI);    // 0 -> 1 -> 0 平滑曲线
      blink = Math.max(0.12, 1 - s * 0.88);
    }

    ctx.clearRect(0, 0, w, h);

    // 1. 清晰且协调的氛围光晕 + 核心磷光光晕
    var gx = cx + mx * cell * 0.8;
    var gy = cy + my * cell * 0.8;
    var outerGrad = ctx.createRadialGradient(cx, cy, cell * 1.5, cx, cy, cell * 18);
    outerGrad.addColorStop(0, 'rgba(56, 255, 116, ' + (0.18 * breathe).toFixed(3) + ')');
    outerGrad.addColorStop(0.45, 'rgba(18, 92, 50, ' + (0.12 * breathe).toFixed(3) + ')');
    outerGrad.addColorStop(1, 'rgba(3, 16, 10, 0)');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, w, h);

    var coreGrad = ctx.createRadialGradient(gx, gy, cell * 0.3, gx, gy, cell * 6.5);
    coreGrad.addColorStop(0, 'rgba(56, 255, 116, ' + (0.26 * breathe * blink).toFixed(3) + ')');
    coreGrad.addColorStop(0.55, 'rgba(56, 255, 116, ' + (0.09 * breathe).toFixed(3) + ')');
    coreGrad.addColorStop(1, 'rgba(56, 255, 116, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. 轨道光环
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 255, 116, ' + (0.14 * breathe).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 9]);
    ctx.lineDashOffset = reduce ? 0 : -now * 0.012;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 7.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(214, 245, 228, ' + (0.075 * breathe).toFixed(3) + ')';
    ctx.setLineDash([2, 14]);
    ctx.lineDashOffset = reduce ? 0 : now * 0.008;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 10.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. 协调的轨道微粒 + 虚空漂浮微粒
    if (!reduce) {
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i], px, py;
        if (m.orbital) {
          var ang = m.a + now * m.s;
          var rad = m.r * cell * (0.96 + 0.04 * Math.sin(now * 0.001 + m.p));
          px = cx + Math.cos(ang) * rad;
          py = cy + Math.sin(ang) * rad;
        } else {
          px = ((m.x * w + Math.sin(now * 0.00045 + m.p) * 24 * m.s) % w + w) % w;
          py = ((m.y * h - now * 0.009 * m.s) % h + h) % h;
        }
        var alpha = (m.orbital ? 0.26 : 0.14) + 0.26 * (0.5 + 0.5 * Math.sin(now * 0.0016 + m.p));
        if (hasMouse) {
          var md = Math.hypot(px - curX, py - curY);
          if (md < 160) alpha += 0.28 * (1 - md / 160);
        }
        ctx.fillStyle = 'rgba(56, 255, 116, ' + Math.min(0.88, alpha).toFixed(3) + ')';
        ctx.fillRect(px, py, m.sz, m.sz);
        if (alpha > 0.36) {
          ctx.fillStyle = 'rgba(56, 255, 116, ' + (alpha * 0.22).toFixed(3) + ')';
          ctx.fillRect(px - m.sz, py - m.sz, m.sz * 3, m.sz * 3);
        }
      }
    }

    // 4. 白环（清晰可见，无缝像素拼接）
    ctx.fillStyle = 'rgba(214, 245, 228, ' + (0.54 * breathe).toFixed(3) + ')';
    for (var r = 0; r < ring.length; r++) {
      ctx.fillRect(Math.floor(ox + ring[r][0] * cell), Math.floor(oy + ring[r][1] * cell), Math.ceil(cell), Math.ceil(cell));
    }

    // 5. 像素绿瞳（清晰明亮 + 无缝拼接 + 丝滑跟随 + 正弦眨眼）
    ctx.fillStyle = 'rgba(56, 255, 116, ' + (0.86 * breathe).toFixed(3) + ')';
    var eyeCy = oy + (5 + my + 0.5) * cell;
    var halfH = Math.max(1.8, cell * 0.5 * blink);
    for (var e = 0; e < eye.length; e++) {
      var ex = ox + (5 + mx + eye[e][0]) * cell;
      var ey = blink < 0.99
        ? (eyeCy + eye[e][1] * cell * blink - halfH)
        : (oy + (5 + my + eye[e][1]) * cell);
      var eh = blink < 0.99 ? halfH * 2 : cell;
      ctx.fillRect(ex, ey, cell + 0.4, eh + 0.4);
    }

    if (!reduce) requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
});
