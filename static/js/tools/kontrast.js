/* WCAG 2 kontrast denetleyici; Flutter, Compose ve Android karsiliklarini verir. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;

  function parseColor(v) {
    v = (v || '').trim();
    var m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(v);
    if (m) return [+m[1], +m[2], +m[3]].every(function (x) { return x <= 255; }) ? [+m[1], +m[2], +m[3]] : null;
    v = v.replace(/^#|^0x/i, '');
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join('');
    if (/^[0-9a-f]{8}$/i.test(v)) v = v.slice(2); // Android #AARRGGBB: alfa yok sayilir
    if (!/^[0-9a-f]{6}$/i.test(v)) return null;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }

  function hex(c) { return c.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase(); }

  function lum(c) {
    var a = c.map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }

  function ratio(a, b) {
    var l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  /* Metin rengini siyaha ya da beyaza dogru adim adim yaklastirip hedef orani gecen ilk rengi bulur. */
  function nearestPassing(fg, bg, target) {
    var toward = lum(bg) > 0.18 ? [0, 0, 0] : [255, 255, 255];
    for (var t = 0.02; t <= 1.0001; t += 0.02) {
      var c = fg.map(function (x, i) { return Math.round(x + (toward[i] - x) * t); });
      if (ratio(c, bg) >= target) return c;
    }
    return null;
  }

  function update() {
    var fg = parseColor($('#fgText').value), bg = parseColor($('#bgText').value);
    var err = $('#err');
    if (!fg || !bg) { err.textContent = 'Renk okunamadı. Örnek: #1A2B3C'; err.hidden = false; return; }
    err.hidden = true;
    $('#fg').value = '#' + hex(fg).toLowerCase();
    $('#bg').value = '#' + hex(bg).toLowerCase();

    var r = ratio(fg, bg);
    $('#ratio').textContent = (Math.floor(r * 100) / 100).toFixed(2) + ':1';
    var s = $('#sample');
    s.style.color = '#' + hex(fg); s.style.background = '#' + hex(bg);

    var checks = $('#checks');
    checks.textContent = '';
    LEVELS
      .forEach(function (c) {
        var pass = r >= c[1];
        checks.appendChild(el('div', { class: 'check-item ' + (pass ? 'pass' : 'fail') }, [
          el('span', { class: 'badge', text: pass ? 'Geçti' : 'Kaldı' }),
          el('span', { text: c[0] + ' (' + c[1] + ':1)' })
        ]));
      });

    var sug = $('#suggest');
    sug.textContent = '';
    if (r < 4.5) {
      var n = nearestPassing(fg, bg, 4.5);
      if (n) {
        var btn = el('button', { type: 'button', class: 'mini-btn', text: 'Uygula' });
        btn.addEventListener('click', function () { $('#fgText').value = '#' + hex(n); update(); });
        sug.appendChild(el('p', { class: 'tool-warn' }, [
          'AA için en yakın metin rengi: ',
          el('span', { class: 'swatch', style: 'background:#' + hex(n) }),
          el('code', { text: '#' + hex(n) }), ' ', btn
        ]));
      }
    }

    var codes = $('#codes');
    codes.textContent = '';
    codes.appendChild(T.codeBlock('Flutter / Compose', 'Color(0xFF' + hex(fg) + ') // metin\nColor(0xFF' + hex(bg) + ') // arka plan'));
    codes.appendChild(T.codeBlock('Android XML / CSS', '#' + hex(fg) + '\n#' + hex(bg)));
  }

  var LEVELS = [['AA normal metin', 4.5], ['AA büyük metin', 3], ['AAA normal metin', 7], ['AAA büyük metin', 4.5], ['Arayüz öğeleri', 3]];

  T.agent({
    name: 'contrast_check',
    title: 'Kontrast denetleyici',
    description: 'Metin ve arka plan rengi arasındaki WCAG 2 kontrast oranını hesaplar; AA ve AAA seviyelerini denetler. AA normal metni geçmiyorsa geçen en yakın metin rengini önerir. Flutter, Compose ve Android karşılıklarını döner.',
    inputSchema: {
      type: 'object',
      properties: {
        foreground: { type: 'string', description: 'Metin rengi: #RGB, #RRGGBB, 0xAARRGGBB ya da rgb(r, g, b).' },
        background: { type: 'string', description: 'Arka plan rengi, aynı biçimlerde.' }
      },
      required: ['foreground', 'background']
    },
    run: function (i) {
      var fg = parseColor(i.foreground), bg = parseColor(i.background);
      if (!fg) throw new Error('Metin rengi okunamadı: ' + i.foreground);
      if (!bg) throw new Error('Arka plan rengi okunamadı: ' + i.background);
      var r = ratio(fg, bg), checks = {};
      LEVELS.forEach(function (c) { checks[c[0] + ' (' + c[1] + ':1)'] = r >= c[1]; });
      var sug = r < 4.5 ? nearestPassing(fg, bg, 4.5) : null;
      return {
        ratio: Math.floor(r * 100) / 100, checks: checks,
        suggested_foreground_for_aa: sug ? '#' + hex(sug) : null,
        foreground: { hex: '#' + hex(fg), flutter: 'Color(0xFF' + hex(fg) + ')' },
        background: { hex: '#' + hex(bg), flutter: 'Color(0xFF' + hex(bg) + ')' }
      };
    }
  });

  $('#fg').addEventListener('input', function () { $('#fgText').value = this.value.toUpperCase(); update(); });
  $('#bg').addEventListener('input', function () { $('#bgText').value = this.value.toUpperCase(); update(); });
  $('#fgText').addEventListener('input', update);
  $('#bgText').addEventListener('input', update);
  $('#swap').addEventListener('click', function () {
    var a = $('#fgText').value; $('#fgText').value = $('#bgText').value; $('#bgText').value = a; update();
  });
  update();
})();
