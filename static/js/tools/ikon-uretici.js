/* Uygulama ikonu uretici: tek gorselden Android ve iOS ikon setini zip olarak verir. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var img = null;

  var ANDROID = [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]];
  // [idiom, nokta boyutu, olcek]
  var IOS = [
    ['iphone', 20, 2], ['iphone', 20, 3], ['iphone', 29, 2], ['iphone', 29, 3],
    ['iphone', 40, 2], ['iphone', 40, 3], ['iphone', 60, 2], ['iphone', 60, 3],
    ['ipad', 20, 1], ['ipad', 20, 2], ['ipad', 29, 1], ['ipad', 29, 2],
    ['ipad', 40, 1], ['ipad', 40, 2], ['ipad', 76, 1], ['ipad', 76, 2], ['ipad', 83.5, 2],
    ['ios-marketing', 1024, 1]
  ];

  function normHex(v) {
    v = v.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join('');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : null;
  }

  function draw(size, opts) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    if (opts.round) {
      g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.closePath(); g.clip();
    }
    if (opts.fill) { g.fillStyle = opts.bg; g.fillRect(0, 0, size, size); }
    var pad = size * opts.pad;
    var box = size - pad * 2;
    var iw = img.naturalWidth || img.width || 1024, ih = img.naturalHeight || img.height || 1024;
    var s = Math.min(box / iw, box / ih);
    var w = iw * s, h = ih * s;
    g.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return c;
  }

  /* iOS ikonlari alfa kanali tasiyamaz: tarayici destekliyorsa 24 bit PNG uret. */
  function toOpaquePng(canvas) {
    if (!T.canRgbPng()) return toPng(canvas);
    return T.rgbPng(canvas).then(function (b) { return b.arrayBuffer(); }).then(function (a) { return new Uint8Array(a); });
  }

  function toPng(canvas) {
    return new Promise(function (res) {
      canvas.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png');
    });
  }

  function options() {
    return {
      bg: normHex($('#bgText').value) || '#FFFFFF',
      pad: (+$('#pad').value) / 100,
      androidFill: $('#androidBg').checked
    };
  }

  function renderPreview() {
    if (!img) return;
    var o = options();
    var box = $('#previews');
    box.textContent = '';
    [['Android', 192, { fill: o.androidFill, bg: o.bg, pad: o.pad }],
     ['Android yuvarlak', 192, { fill: o.androidFill, bg: o.bg, pad: o.pad, round: true }],
     ['iOS', 180, { fill: true, bg: o.bg, pad: o.pad, ios: true }],
     ['Küçük (48)', 48, { fill: o.androidFill, bg: o.bg, pad: o.pad }]
    ].forEach(function (p) {
      var c = draw(p[1], p[2]);
      c.className = 'icon-prev' + (p[2].ios ? ' ios' : '');
      box.appendChild(el('figure', {}, [c, el('figcaption', { text: p[0] })]));
    });
    $('#preview').hidden = false;
  }

  function load(file) {
    var err = $('#err');
    err.hidden = true;
    if (!file || !/^image\//.test(file.type)) { err.textContent = 'Lütfen bir görsel dosyası seç.'; err.hidden = false; return; }
    var url = URL.createObjectURL(file);
    var i = new Image();
    i.onload = function () {
      img = i;
      var w = i.naturalWidth, h = i.naturalHeight;
      if (w && h && (w < 1024 || h < 1024)) {
        err.textContent = 'Görsel ' + w + '×' + h + ' piksel. 1024 piksel altındaki görseller büyük boyutlarda bulanık görünebilir.';
        err.hidden = false;
      }
      renderPreview();
    };
    i.onerror = function () { err.textContent = 'Görsel açılamadı.'; err.hidden = false; };
    i.src = url;
  }

  async function download() {
    if (!img) return;
    var btn = $('#download'), status = $('#status');
    btn.disabled = true; status.textContent = 'Hazırlanıyor...';
    var o = options(), files = [];
    for (var a = 0; a < ANDROID.length; a++) {
      var d = ANDROID[a];
      files.push({ name: 'android/mipmap-' + d[0] + '/ic_launcher.png', data: await toPng(draw(d[1], { fill: o.androidFill, bg: o.bg, pad: o.pad })) });
      files.push({ name: 'android/mipmap-' + d[0] + '/ic_launcher_round.png', data: await toPng(draw(d[1], { fill: o.androidFill, bg: o.bg, pad: o.pad, round: true })) });
    }
    files.push({ name: 'android/playstore-icon.png', data: await toPng(draw(512, { fill: o.androidFill, bg: o.bg, pad: o.pad })) });

    var images = [], done = {};
    for (var k = 0; k < IOS.length; k++) {
      var it = IOS[k], px = Math.round(it[1] * it[2]);
      var fname = 'icon-' + px + '.png';
      if (!done[fname]) {
        files.push({ name: 'ios/AppIcon.appiconset/' + fname, data: await toOpaquePng(draw(px, { fill: true, bg: o.bg, pad: o.pad })) });
        done[fname] = true;
      }
      images.push({ size: it[1] + 'x' + it[1], idiom: it[0], filename: fname, scale: it[2] + 'x' });
    }
    var contents = JSON.stringify({ images: images, info: { version: 1, author: 'murattarslan.com' } }, null, 2);
    files.push({ name: 'ios/AppIcon.appiconset/Contents.json', data: new TextEncoder().encode(contents) });

    var blob = window.makeZip(files);
    var a2 = document.createElement('a');
    a2.href = URL.createObjectURL(blob);
    a2.download = 'uygulama-ikonlari.zip';
    document.body.appendChild(a2); a2.click(); a2.remove();
    setTimeout(function () { URL.revokeObjectURL(a2.href); }, 4000);
    btn.disabled = false;
    status.textContent = files.length + ' dosya indirildi.';
  }

  var drop = $('#drop');
  $('#file').addEventListener('change', function (e) { load(e.target.files[0]); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) { load(e.dataTransfer.files[0]); });

  $('#bg').addEventListener('input', function () { $('#bgText').value = this.value.toUpperCase(); renderPreview(); });
  $('#bgText').addEventListener('input', function () {
    var h = normHex(this.value);
    if (h) { $('#bg').value = h.toLowerCase(); renderPreview(); }
  });
  $('#pad').addEventListener('input', function () { $('#padVal').textContent = '%' + this.value; renderPreview(); });
  $('#androidBg').addEventListener('change', renderPreview);
  $('#download').addEventListener('click', download);
})();
