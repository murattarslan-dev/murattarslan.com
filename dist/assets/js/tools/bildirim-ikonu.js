/* Bildirim ikonu uretici: gorselden beyaz siluet, 5 yogunlukta zip. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var img = null, src = 'alpha';
  var SIZES = [['mdpi', 24], ['hdpi', 36], ['xhdpi', 48], ['xxhdpi', 72], ['xxxhdpi', 96]];

  /* Beyaz silueti verilen boyutta cizer. Siluet once 4 kat buyuk cizilip kucultulur (kenarlar yumusak olsun). */
  function silhouette(size, color) {
    var big = size * 4;
    var c = document.createElement('canvas'); c.width = c.height = big;
    var g = c.getContext('2d', { willReadFrequently: true });
    var pad = big * (+$('#pad').value / 100), box = big - pad * 2;
    var iw = img.naturalWidth || 512, ih = img.naturalHeight || 512, s = Math.min(box / iw, box / ih);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (big - iw * s) / 2, (big - ih * s) / 2, iw * s, ih * s);
    var d = g.getImageData(0, 0, big, big), p = d.data;
    var thr = +$('#thr').value / 100 * 255, inv = $('#invert').checked;
    var rgb = color || [255, 255, 255];
    for (var i = 0; i < p.length; i += 4) {
      var a;
      if (src === 'alpha') a = p[i + 3];
      else {
        var l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        var on = inv ? l < thr : l > thr;
        a = on ? p[i + 3] : 0;
      }
      p[i] = rgb[0]; p[i + 1] = rgb[1]; p[i + 2] = rgb[2]; p[i + 3] = a;
    }
    g.putImageData(d, 0, 0);
    var out = document.createElement('canvas'); out.width = out.height = size;
    var og = out.getContext('2d');
    og.imageSmoothingQuality = 'high';
    og.drawImage(c, 0, 0, size, size);
    return out;
  }

  /* Gorselin anlamli bir saydamligi var mi? */
  function hasAlpha() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 64, 64);
    var p = g.getImageData(0, 0, 64, 64).data, t = 0;
    for (var i = 3; i < p.length; i += 4) if (p[i] < 200) t++;
    return t > 64 * 64 * 0.05;
  }

  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function accent() {
    var v = $('#accentText').value.trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : '#5B2BE0';
  }

  function render() {
    if (!img) return;
    var warn = $('#err');
    if (src === 'alpha' && !hasAlpha()) {
      warn.textContent = 'Görselde saydam alan yok; siluet dolu bir kare olur. "Parlaklık" seçeneğine geç ya da arka planı saydam bir görsel kullan.';
      warn.hidden = false;
    } else warn.hidden = true;

    var sb = $('#sbIcons'); sb.textContent = '';
    var w = silhouette(48); w.className = 'sb-icon'; sb.appendChild(w);
    var tin = $('#tinted'); tin.textContent = '';
    var t = silhouette(48, hexRgb(accent())); tin.appendChild(t);

    var box = $('#sizes'); box.textContent = '';
    SIZES.forEach(function (s) {
      var c = silhouette(s[1]); c.className = 'notif-size';
      c.style.width = c.style.height = s[1] + 'px';
      box.appendChild(el('figure', {}, [c, el('figcaption', { text: s[0] + ' · ' + s[1] + ' px' })]));
    });
    $('#preview').hidden = false;
  }

  function load(file) {
    if (!file || !/^image\//.test(file.type)) return;
    var i = new Image();
    i.onload = function () { img = i; render(); };
    i.src = URL.createObjectURL(file);
  }

  function toBytes(canvas) {
    return new Promise(function (res) { canvas.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png'); });
  }

  async function download() {
    var files = [];
    for (var k = 0; k < SIZES.length; k++) {
      files.push({ name: 'res/drawable-' + SIZES[k][0] + '/ic_stat_notification.png', data: await toBytes(silhouette(SIZES[k][1])) });
    }
    var xml = '<!-- AndroidManifest.xml, <application> icine -->\n' +
      '<meta-data\n    android:name="com.google.firebase.messaging.default_notification_icon"\n    android:resource="@drawable/ic_stat_notification" />\n' +
      '<meta-data\n    android:name="com.google.firebase.messaging.default_notification_color"\n    android:resource="@color/notification_color" />\n\n' +
      '<!-- res/values/colors.xml -->\n<color name="notification_color">' + accent() + '</color>\n\n' +
      '// NotificationCompat ile:\n// .setSmallIcon(R.drawable.ic_stat_notification)\n// .setColor(ContextCompat.getColor(context, R.color.notification_color))\n';
    files.push({ name: 'AndroidManifest-snippet.xml', data: new TextEncoder().encode(xml) });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(window.makeZip(files));
    a.download = 'bildirim-ikonu.zip';
    document.body.appendChild(a); a.click(); a.remove();
    $('#status').textContent = files.length + ' dosya indirildi.';
  }

  document.querySelectorAll('[data-src]').forEach(function (b) {
    b.addEventListener('click', function () {
      src = b.dataset.src;
      document.querySelectorAll('[data-src]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      $('#lumaBox').hidden = src !== 'luma';
      render();
    });
  });
  $('#thr').addEventListener('input', function () { $('#thrVal').textContent = this.value; render(); });
  $('#invert').addEventListener('change', render);
  $('#pad').addEventListener('input', function () { $('#padVal').textContent = '%' + this.value; render(); });
  $('#accent').addEventListener('input', function () { $('#accentText').value = this.value.toUpperCase(); render(); });
  $('#accentText').addEventListener('input', render);
  $('#download').addEventListener('click', download);
  $('#file').addEventListener('change', function (e) { load(e.target.files[0]); e.target.value = ''; });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { load(e.dataTransfer.files[0]); });
})();
