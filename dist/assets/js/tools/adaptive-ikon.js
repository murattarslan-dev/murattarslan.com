/* Adaptive icon ve splash onizleyici. Katman 108 dp; gorunen alan 72 dp; guvenli alan 66 dp cap. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var fg = null, bgImg = null;
  var DENS = [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]];

  // Maske yollari: birim kare (0..1) icinde ciziliyor
  var MASKS = [
    ['Daire', function (g, s) { g.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); }],
    ['Squircle', function (g, s) {
      var n = 4, r = s / 2;
      for (var i = 0; i <= 360; i++) {
        var t = i * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
        var x = r + r * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n), y = r + r * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
    }],
    ['Yuvarlak kare', function (g, s) { rr(g, 0, 0, s, s, [s * 0.22, s * 0.22, s * 0.22, s * 0.22]); }],
    ['Gözyaşı', function (g, s) { rr(g, 0, 0, s, s, [s * 0.5, s * 0.5, s * 0.1, s * 0.5]); }],
    ['Kare', function (g, s) { rr(g, 0, 0, s, s, [s * 0.06, s * 0.06, s * 0.06, s * 0.06]); }]
  ];
  function rr(g, x, y, w, h, r) { // r: sol ust, sag ust, sag alt, sol alt
    g.moveTo(x + r[0], y);
    g.lineTo(x + w - r[1], y); g.quadraticCurveTo(x + w, y, x + w, y + r[1]);
    g.lineTo(x + w, y + h - r[2]); g.quadraticCurveTo(x + w, y + h, x + w - r[2], y + h);
    g.lineTo(x + r[3], y + h); g.quadraticCurveTo(x, y + h, x, y + h - r[3]);
    g.lineTo(x, y + r[0]); g.quadraticCurveTo(x, y, x + r[0], y);
  }

  function bgColor() {
    var v = $('#bgText').value.trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v : '#5B2BE0';
  }
  function hexOf(inputId, fallback) {
    var v = $(inputId).value.trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : fallback;
  }

  /* 108 dp'lik katmani verilen piksel boyutunda cizer. which: 'bg' | 'fg' | 'both' | 'mono' */
  function layer(px, which) {
    var c = document.createElement('canvas'); c.width = c.height = px;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    if (which === 'bg' || which === 'both') {
      if (bgImg) {
        var s0 = Math.max(px / bgImg.naturalWidth, px / bgImg.naturalHeight);
        g.drawImage(bgImg, (px - bgImg.naturalWidth * s0) / 2, (px - bgImg.naturalHeight * s0) / 2, bgImg.naturalWidth * s0, bgImg.naturalHeight * s0);
      } else { g.fillStyle = bgColor(); g.fillRect(0, 0, px, px); }
    }
    if (fg && which !== 'bg') {
      var box = px * (+$('#scale').value / 100);
      var iw = fg.naturalWidth || 512, ih = fg.naturalHeight || 512, s = Math.min(box / iw, box / ih);
      g.drawImage(fg, (px - iw * s) / 2, (px - ih * s) / 2, iw * s, ih * s);
      if (which === 'mono') {
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, px, px);
        g.globalCompositeOperation = 'source-over';
      }
    }
    return c;
  }

  /* Gorunen 72 dp'yi verilen maskeyle ciz */
  function masked(size, maskFn) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    var full = size * 108 / 72, off = (full - size) / 2;
    g.save(); g.beginPath(); maskFn(g, size); g.closePath(); g.clip();
    g.drawImage(layer(Math.round(full * 2), 'both'), -off, -off, full, full);
    g.restore();
    if ($('#safe').checked) {
      g.setLineDash([4, 4]); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.9)';
      g.beginPath(); g.arc(size / 2, size / 2, size * 33 / 72, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineDashOffset = 4; g.stroke();
    }
    return c;
  }

  /* On plan guvenli alan disina tasiyor mu? */
  function overflow() {
    if (!fg) return 0;
    var n = 216, c = layer(n, 'fg'), d = c.getContext('2d').getImageData(0, 0, n, n).data, out = 0, r = n * 33 / 108, cx = n / 2;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (d[(y * n + x) * 4 + 3] > 40 && Math.hypot(x + 0.5 - cx, y + 0.5 - cx) > r) out++;
    }
    return out;
  }

  function splash() {
    var cv = $('#splash'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = hexOf('#splashColorText', '#FFFFFF');
    g.fillRect(0, 0, W, H);
    // 240 dp ikon kutusu ekran genisliginin ~yuzde 58'i (412 dp genislikte bir telefon varsayimi)
    var withBg = $('#splashBg').checked;
    var box = W * (withBg ? 240 : 288) / 412, circle = box * 2 / 3;
    var lay = layer(Math.round(box * 2), withBg ? 'both' : 'fg');
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, circle / 2, 0, Math.PI * 2); g.clip();
    g.drawImage(lay, (W - box) / 2, (H - box) / 2, box, box);
    g.restore();
  }

  function render() {
    $('#scaleVal').textContent = '%' + $('#scale').value;
    var grid = $('#masks'); grid.textContent = '';
    MASKS.forEach(function (m) {
      var c = masked(150, m[1]);
      grid.appendChild(el('figure', {}, [c, el('figcaption', { text: m[0] })]));
    });
    splash();
    var o = overflow(), w = $('#warn');
    if (!fg) { w.textContent = 'Önizleme için bir ön plan görseli seç.'; w.hidden = false; }
    else if (o > 30) { w.textContent = 'Ön planın bir kısmı 66 dp güvenli alanın dışında; bazı başlatıcılarda kırpılabilir. Boyutu küçültmeyi dene.'; w.hidden = false; }
    else w.hidden = true;
  }

  function loadImg(file, cb) {
    if (!file || !/^image\//.test(file.type)) return;
    var i = new Image(); i.onload = function () { cb(i); render(); }; i.src = URL.createObjectURL(file);
  }

  function toBytes(canvas) {
    return new Promise(function (res) { canvas.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png'); });
  }

  async function download() {
    if (!fg) { $('#status').textContent = 'Önce bir ön plan görseli seç.'; return; }
    var files = [], enc = new TextEncoder();
    for (var k = 0; k < DENS.length; k++) {
      var px = Math.round(108 * DENS[k][1]), dir = 'res/mipmap-' + DENS[k][0] + '/';
      files.push({ name: dir + 'ic_launcher_foreground.png', data: await toBytes(layer(px, 'fg')) });
      files.push({ name: dir + 'ic_launcher_monochrome.png', data: await toBytes(layer(px, 'mono')) });
      if (bgImg) files.push({ name: dir + 'ic_launcher_background.png', data: await toBytes(layer(px, 'bg')) });
    }
    var bgRef = bgImg ? '@mipmap/ic_launcher_background' : '@color/ic_launcher_background';
    var xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n' +
      '    <background android:drawable="' + bgRef + '" />\n    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n' +
      '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />\n</adaptive-icon>\n';
    files.push({ name: 'res/mipmap-anydpi-v26/ic_launcher.xml', data: enc.encode(xml) });
    files.push({ name: 'res/mipmap-anydpi-v26/ic_launcher_round.xml', data: enc.encode(xml) });
    if (!bgImg) files.push({ name: 'res/values/ic_launcher_background.xml', data: enc.encode('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">' + bgColor().toUpperCase() + '</color>\n</resources>\n') });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(window.makeZip(files));
    a.download = 'adaptive-ikon.zip';
    document.body.appendChild(a); a.click(); a.remove();
    $('#status').textContent = files.length + ' dosya indirildi.';
  }

  function bindDrop(dropId, inputId, cb) {
    var d = $(dropId);
    $(inputId).addEventListener('change', function (e) { loadImg(e.target.files[0], cb); e.target.value = ''; });
    if (!d) return;
    ['dragenter', 'dragover'].forEach(function (t) { d.addEventListener(t, function (e) { e.preventDefault(); d.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { d.addEventListener(t, function (e) { e.preventDefault(); d.classList.remove('over'); }); });
    d.addEventListener('drop', function (e) { loadImg(e.dataTransfer.files[0], cb); });
  }
  bindDrop('#dropFg', '#fileFg', function (i) { fg = i; });
  bindDrop(null, '#fileBg', function (i) { bgImg = i; $('#bgInfo').textContent = 'Arka plan görseli kullanılıyor. Renge dönmek için bir renk seç.'; });

  function colorSync(picker, text, after) {
    $(picker).addEventListener('input', function () { $(text).value = this.value.toUpperCase(); if (after) after(); render(); });
    $(text).addEventListener('input', function () { if (after) after(); render(); });
  }
  colorSync('#bg', '#bgText', function () { bgImg = null; $('#bgInfo').textContent = 'Düz renk kullanılıyor.'; });
  colorSync('#splashColor', '#splashColorText');
  ['#scale', '#safe', '#splashBg'].forEach(function (s) { $(s).addEventListener('input', render); $(s).addEventListener('change', render); });
  $('#download').addEventListener('click', download);
  render();
})();
