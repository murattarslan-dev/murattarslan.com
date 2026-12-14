/* QR kod uretici (qrcode-generator, MIT). */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$;
  var qr = null;
  // Turkce karakterler icin UTF-8 kodlama (kutuphanenin varsayilani yalnizca Latin-1)
  window.qrcode.stringToBytes = function (str) { return Array.from(new TextEncoder().encode(str)); };

  function hex(id, fb) {
    var v = $(id).value.trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : fb;
  }
  function lum(h) {
    var c = [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function make() {
    var text = $('#text').value, err = $('#err');
    err.hidden = true;
    if (!text) { qr = null; return; }
    try {
      qr = window.qrcode(0, $('#ecl').value);
      qr.addData(text, 'Byte');
      qr.make();
    } catch (e) {
      qr = null;
      err.textContent = 'Metin bu hata düzeltme seviyesi için çok uzun. Metni kısalt ya da seviyeyi düşür.';
      err.hidden = false;
    }
  }

  function draw(canvas, px) {
    var n = qr.getModuleCount(), quiet = 4, total = n + quiet * 2;
    var cell = Math.max(1, Math.floor(px / total)), size = cell * total;
    canvas.width = canvas.height = size;
    var g = canvas.getContext('2d');
    g.fillStyle = hex('#bgText', '#FFFFFF'); g.fillRect(0, 0, size, size);
    g.fillStyle = hex('#fgText', '#16151A');
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    return size;
  }

  function render() {
    make();
    $('#sizeVal').textContent = $('#size').value;
    var cv = $('#qr');
    if (!qr) { cv.width = cv.height = 0; $('#info').textContent = ''; return; }
    draw(cv, 320);
    var n = qr.getModuleCount();
    $('#info').textContent = 'Sürüm ' + ((n - 17) / 4) + ' · ' + n + '×' + n + ' modül · ' + new TextEncoder().encode($('#text').value).length + ' bayt';
    var fg = hex('#fgText', '#16151A'), bg = hex('#bgText', '#FFFFFF');
    var l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    var err = $('#err');
    if (l1 > l2) { err.textContent = 'Kod rengi arka plandan açık; bazı okuyucular ters renkli kodu tanımaz.'; err.hidden = false; }
    else if (ratio < 3) { err.textContent = 'Renkler arasındaki kontrast düşük; kod okunmayabilir.'; err.hidden = false; }
  }

  function save(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  $('#png').addEventListener('click', function () {
    if (!qr) return;
    var c = document.createElement('canvas');
    draw(c, +$('#size').value);
    c.toBlob(function (b) { save(b, 'qr-kod.png'); }, 'image/png');
  });
  $('#svg').addEventListener('click', function () {
    if (!qr) return;
    var n = qr.getModuleCount(), q = 4, t = n + q * 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges">' +
      '<rect width="100%" height="100%" fill="' + hex('#bgText', '#FFFFFF') + '"/><path fill="' + hex('#fgText', '#16151A') + '" d="' + d + '"/></svg>';
    save(new Blob([svg], { type: 'image/svg+xml' }), 'qr-kod.svg');
  });
  function hexArg(v, fb) {
    v = String(v || '').trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : fb;
  }

  T.agent({
    name: 'qr_code',
    title: 'QR kod üretici',
    description: 'Metni, test linkini ya da deep link adresini QR koda çevirir. Türkçe karakterler UTF-8 olarak kodlanır. SVG metni, QR sürümü, modül sayısı ve renk uyarıları döner.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'QR koda çevrilecek metin ya da adres, örneğin ornekapp://siparis/42.' },
        error_correction: { type: 'string', enum: ['L', 'M', 'Q', 'H'], description: 'Hata düzeltme seviyesi. Varsayılan M.' },
        foreground: { type: 'string', description: 'Kod rengi, #RRGGBB. Varsayılan #16151A.' },
        background: { type: 'string', description: 'Arka plan rengi, #RRGGBB. Varsayılan #FFFFFF.' }
      },
      required: ['text']
    },
    run: function (i) {
      if (!i.text) throw new Error('text boş olamaz.');
      var q = window.qrcode(0, i.error_correction || 'M');
      try { q.addData(String(i.text), 'Byte'); q.make(); }
      catch (e) { throw new Error('Metin bu hata düzeltme seviyesi için çok uzun. Metni kısalt ya da seviyeyi düşür.'); }
      var fg = hexArg(i.foreground, '#16151A'), bg = hexArg(i.background, '#FFFFFF');
      var n = q.getModuleCount(), qz = 4, t = n + qz * 2, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + qz) + ' ' + (r + qz) + 'h1v1h-1z';
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges">' +
        '<rect width="100%" height="100%" fill="' + bg + '"/><path fill="' + fg + '" d="' + d + '"/></svg>';
      var l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), warnings = [];
      if (l1 > l2) warnings.push('Kod rengi arka plandan açık; bazı okuyucular ters renkli kodu tanımaz.');
      else if (ratio < 3) warnings.push('Renkler arasındaki kontrast düşük; kod okunmayabilir.');
      return { svg: svg, version: (n - 17) / 4, modules: n, bytes: new TextEncoder().encode(String(i.text)).length, warnings: warnings };
    }
  });

  [['#fg', '#fgText'], ['#bg', '#bgText']].forEach(function (p) {
    $(p[0]).addEventListener('input', function () { $(p[1]).value = this.value.toUpperCase(); render(); });
    $(p[1]).addEventListener('input', render);
  });
  ['#text', '#ecl', '#size'].forEach(function (s) { $(s).addEventListener('input', render); $(s).addEventListener('change', render); });
  render();
})();
