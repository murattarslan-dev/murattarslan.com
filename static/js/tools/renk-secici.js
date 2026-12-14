/* Renk secici: koddan renk, gorselden piksel rengi ve baskin renk paleti. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var probe = document.createElement('canvas').getContext('2d');

  function hex2(n) { return ('0' + n.toString(16)).slice(-2).toUpperCase(); }
  function toHex(c) { return '#' + hex2(c[0]) + hex2(c[1]) + hex2(c[2]); }

  /* Her turlu girdiyi [r,g,b,a] yapar. CSS adlari ve hsl() icin tarayicinin cozumleyicisini kullanir. */
  function parse(v) {
    v = (v || '').trim();
    if (!v) return null;
    var m = /^(?:0x|#)?([0-9a-f]{8})$/i.exec(v);
    if (m && (/^0x/i.test(v) || v.length === 9)) { // Android/Flutter AARRGGBB
      var h = m[1];
      return [parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), parseInt(h.slice(6, 8), 16), parseInt(h.slice(0, 2), 16) / 255];
    }
    if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
    probe.fillStyle = '#010203';
    probe.fillStyle = v;
    var out = probe.fillStyle;
    if (out === '#010203' && v.toLowerCase() !== '#010203') return null;
    if (out[0] === '#') return [parseInt(out.slice(1, 3), 16), parseInt(out.slice(3, 5), 16), parseInt(out.slice(5, 7), 16), 1];
    var r = /rgba?\(([^)]+)\)/.exec(out);
    if (!r) return null;
    var p = r[1].split(',').map(parseFloat);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }

  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  function formats(c) {
    var hex = toHex(c), a = c[3] === undefined ? 1 : c[3];
    var aHex = hex2(Math.round(a * 255)), hsl = toHsl(c);
    return [
      ['HEX', a < 1 ? hex + aHex : hex],
      ['RGB', a < 1 ? 'rgba(' + c[0] + ', ' + c[1] + ', ' + c[2] + ', ' + (+a.toFixed(2)) + ')' : 'rgb(' + c[0] + ', ' + c[1] + ', ' + c[2] + ')'],
      ['HSL', 'hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)'],
      ['Flutter / Compose', 'Color(0x' + aHex + hex.slice(1) + ')'],
      ['Android XML', '#' + aHex + hex.slice(1)],
      ['SwiftUI', 'Color(red: ' + (c[0] / 255).toFixed(3) + ', green: ' + (c[1] / 255).toFixed(3) + ', blue: ' + (c[2] / 255).toFixed(3) + (a < 1 ? ', opacity: ' + (+a.toFixed(2)) : '') + ')']
    ];
  }

  T.agent({
    name: 'color_convert',
    title: 'Renk seçici',
    description: 'Bir renk kodunu HEX, RGB, HSL, Flutter/Compose Color, Android XML ve SwiftUI biçimlerine çevirir. #RRGGBB, 0xAARRGGBB, rgb(), hsl() ve CSS renk adlarını (ör. teal) okur.',
    inputSchema: {
      type: 'object',
      properties: { color: { type: 'string', description: 'Renk kodu ya da CSS renk adı.' } },
      required: ['color']
    },
    run: function (i) {
      var c = parse(i.color);
      if (!c) throw new Error('Renk okunamadı: ' + i.color + '. Örnek: #1A2B3C, rgb(26, 43, 60) ya da teal');
      var out = {};
      formats(c).forEach(function (r) { out[r[0]] = r[1]; });
      return out;
    }
  });

  function show(c, source) {
    var err = $('#err');
    if (!c) { err.textContent = 'Renk okunamadı. Örnek: #1A2B3C, rgb(26, 43, 60) ya da teal'; err.hidden = false; return; }
    err.hidden = true;
    var hex = toHex(c), a = c[3] === undefined ? 1 : c[3];
    var aHex = hex2(Math.round(a * 255));
    $('#swatch').style.background = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    $('#native').value = hex.toLowerCase();
    if (source !== 'code') $('#code').value = a < 1 ? '#' + aHex + hex.slice(1) : hex;
    var rows = formats(c);
    var box = $('#formats');
    box.textContent = '';
    rows.forEach(function (r) {
      var btn = el('button', { type: 'button', class: 'mini-btn', text: 'Kopyala' });
      btn.addEventListener('click', function () { T.copyText(r[1], btn); });
      box.appendChild(el('div', { class: 'fmt-row' }, [el('span', { class: 'fmt-label', text: r[0] }), el('code', { text: r[1] }), btn]));
    });
  }

  /* --- Gorsel --- */
  var pic = $('#pic'), pctx = pic.getContext('2d', { willReadFrequently: true });
  var loupe = $('#loupe'), lctx = loupe.getContext('2d');
  var full = null; // tam cozunurluklu piksel verisi

  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) return;
    var img = new Image();
    img.onload = function () {
      var W = img.naturalWidth, H = img.naturalHeight;
      var src = document.createElement('canvas');
      src.width = W; src.height = H;
      var sctx = src.getContext('2d', { willReadFrequently: true });
      sctx.drawImage(img, 0, 0);
      full = { w: W, h: H, data: sctx.getImageData(0, 0, W, H).data, canvas: src };
      $('#imgBox').hidden = false;
      $('#drop').classList.add('compact');
      drawPic();
      palette();
    };
    img.src = URL.createObjectURL(file);
  }

  function drawPic() {
    if (!full) return;
    var maxW = Math.min($('#imgBox').clientWidth || 700, 760), maxH = 520;
    var s = Math.min(maxW / full.w, maxH / full.h, 1);
    var dpr = window.devicePixelRatio || 1;
    pic.style.width = Math.round(full.w * s) + 'px';
    pic.style.height = Math.round(full.h * s) + 'px';
    pic.width = Math.round(full.w * s * dpr); pic.height = Math.round(full.h * s * dpr);
    pctx.imageSmoothingEnabled = true;
    pctx.drawImage(full.canvas, 0, 0, pic.width, pic.height);
  }

  function pixelAt(e) {
    var r = pic.getBoundingClientRect();
    var x = Math.floor((e.clientX - r.left) / r.width * full.w);
    var y = Math.floor((e.clientY - r.top) / r.height * full.h);
    x = Math.max(0, Math.min(full.w - 1, x)); y = Math.max(0, Math.min(full.h - 1, y));
    var i = (y * full.w + x) * 4, d = full.data;
    return { x: x, y: y, c: [d[i], d[i + 1], d[i + 2], d[i + 3] / 255], px: e.clientX - r.left, py: e.clientY - r.top };
  }

  function drawLoupe(p) {
    var n = 11, cell = loupe.width / n, half = (n - 1) / 2;
    lctx.imageSmoothingEnabled = false;
    lctx.clearRect(0, 0, loupe.width, loupe.height);
    lctx.drawImage(full.canvas, p.x - half, p.y - half, n, n, 0, 0, loupe.width, loupe.height);
    lctx.strokeStyle = '#fff'; lctx.lineWidth = 2;
    lctx.strokeRect(half * cell, half * cell, cell, cell);
    lctx.strokeStyle = '#000'; lctx.lineWidth = 1;
    lctx.strokeRect(half * cell - 1.5, half * cell - 1.5, cell + 3, cell + 3);
    loupe.style.left = (p.px + 18) + 'px';
    loupe.style.top = (p.py - 140) + 'px';
    loupe.style.display = 'block';
  }

  pic.addEventListener('pointermove', function (e) { if (full && e.pointerType === 'mouse') drawLoupe(pixelAt(e)); });
  pic.addEventListener('pointerleave', function () { loupe.style.display = 'none'; });
  pic.addEventListener('pointerdown', function (e) {
    if (!full) return;
    var p = pixelAt(e);
    drawLoupe(p);
    show(p.c);
    if (e.pointerType !== 'mouse') setTimeout(function () { loupe.style.display = 'none'; }, 900);
    $('#swatch').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  /* --- Baskin renkler: ornekleme + k-means --- */
  function palette() {
    var maxSide = 160, s = Math.min(1, maxSide / Math.max(full.w, full.h));
    var w = Math.max(1, Math.round(full.w * s)), h = Math.max(1, Math.round(full.h * s));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(full.canvas, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, pts = [];
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 127) pts.push([d[i], d[i + 1], d[i + 2]]);
    if (!pts.length) return;

    // Baslangic merkezleri: 4 bitlik kovalardaki en kalabalik renkler
    var buckets = {};
    pts.forEach(function (p) {
      var k = (p[0] >> 4) + ',' + (p[1] >> 4) + ',' + (p[2] >> 4);
      (buckets[k] = buckets[k] || { n: 0, s: [0, 0, 0] }).n++;
      buckets[k].s[0] += p[0]; buckets[k].s[1] += p[1]; buckets[k].s[2] += p[2];
    });
    var K = 10, centers = Object.keys(buckets).map(function (k) { return buckets[k]; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, K)
      .map(function (b) { return [b.s[0] / b.n, b.s[1] / b.n, b.s[2] / b.n]; });

    var assign = new Array(pts.length);
    for (var it = 0; it < 8; it++) {
      var sums = centers.map(function () { return [0, 0, 0, 0]; });
      for (var j = 0; j < pts.length; j++) {
        var p = pts[j], best = 0, bd = Infinity;
        for (var k = 0; k < centers.length; k++) {
          var q = centers[k], dd = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]);
          if (dd < bd) { bd = dd; best = k; }
        }
        assign[j] = best;
        var sm = sums[best]; sm[0] += p[0]; sm[1] += p[1]; sm[2] += p[2]; sm[3]++;
      }
      centers = centers.map(function (q, k) { var sm = sums[k]; return sm[3] ? [sm[0] / sm[3], sm[1] / sm[3], sm[2] / sm[3], sm[3]] : [q[0], q[1], q[2], 0]; });
    }

    // Birbirine cok yakin merkezleri birlestir, kucuk paylari at
    var list = centers.filter(function (q) { return q[3] > 0; }).sort(function (a, b) { return b[3] - a[3]; });
    var merged = [];
    list.forEach(function (q) {
      var near = merged.find(function (m) { return Math.abs(m[0] - q[0]) + Math.abs(m[1] - q[1]) + Math.abs(m[2] - q[2]) < 36; });
      if (near) {
        var t = near[3] + q[3];
        for (var z = 0; z < 3; z++) near[z] = (near[z] * near[3] + q[z] * q[3]) / t;
        near[3] = t;
      } else merged.push(q.slice());
    });
    merged.sort(function (a, b) { return b[3] - a[3]; });

    var box = $('#palette');
    box.textContent = '';
    merged.slice(0, 8).forEach(function (q) {
      var col = [Math.round(q[0]), Math.round(q[1]), Math.round(q[2]), 1];
      var pct = q[3] / pts.length * 100;
      if (pct < 0.5) return;
      var item = el('button', { type: 'button', class: 'pal-item', title: 'Kodları göster' }, [
        el('span', { class: 'pal-sw', style: 'background:' + toHex(col) }),
        el('span', { class: 'pal-hex', text: toHex(col) }),
        el('span', { class: 'pal-pct', text: '%' + (pct >= 10 ? Math.round(pct) : pct.toFixed(1)) })
      ]);
      item.addEventListener('click', function () { show(col); $('#swatch').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      box.appendChild(item);
    });
  }

  /* --- Baglantilar --- */
  $('#code').addEventListener('input', function () { var c = parse(this.value); if (c) show(c, 'code'); else if (this.value.trim().length > 6) show(null); });
  $('#native').addEventListener('input', function () { show(parse(this.value)); });
  $('#file').addEventListener('change', function (e) { loadFile(e.target.files[0]); e.target.value = ''; });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { loadFile(e.dataTransfer.files[0]); });
  document.addEventListener('paste', function (e) {
    var items = (e.clipboardData || {}).items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image/') === 0) { loadFile(items[i].getAsFile()); e.preventDefault(); return; }
    }
  });
  window.addEventListener('resize', drawPic);

  // Ekrandan renk secme (yalnizca destekleyen tarayicilarda, ör. Chrome)
  if ('EyeDropper' in window) {
    var btn = $('#eyedrop');
    btn.hidden = false;
    btn.addEventListener('click', function () {
      new window.EyeDropper().open().then(function (r) { show(parse(r.sRGBHex)); }).catch(function () { /* vazgecildi */ });
    });
  }

  show(parse($('#code').value));
})();
