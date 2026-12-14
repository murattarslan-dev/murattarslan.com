/* Material 3 renk semasi: Material Color Utilities (tonal spot) ile acik ve koyu sema. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el, M = window.M3;
  var theme = 'light';

  // Flutter ColorScheme ve Compose ColorScheme'de ortak olan roller
  var ROLES = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
    'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
    'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
    'error', 'onError', 'errorContainer', 'onErrorContainer',
    'surface', 'onSurface', 'onSurfaceVariant', 'surfaceDim', 'surfaceBright',
    'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
    'outline', 'outlineVariant', 'inverseSurface', 'inversePrimary', 'shadow', 'scrim', 'surfaceTint'];
  // Swatch olarak cift gosterilecek roller (zemin + ustundeki metin)
  var PAIRS = [['primary', 'onPrimary'], ['primaryContainer', 'onPrimaryContainer'], ['secondary', 'onSecondary'],
    ['secondaryContainer', 'onSecondaryContainer'], ['tertiary', 'onTertiary'], ['tertiaryContainer', 'onTertiaryContainer'],
    ['error', 'onError'], ['errorContainer', 'onErrorContainer'], ['surface', 'onSurface'], ['surfaceContainer', 'onSurfaceVariant'],
    ['surfaceContainerHighest', 'onSurface'], ['inverseSurface', 'inverseOnSurface'], ['outline', 'surface'], ['outlineVariant', 'onSurface']];

  function normHex(v) {
    v = (v || '').trim().replace(/^#|^0x(ff)?/i, '');
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join('');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : null;
  }

  function scheme(seed, dark) {
    var s = new M.SchemeTonalSpot(M.Hct.fromInt(M.argbFromHex(seed)), dark, 0);
    var out = {};
    ROLES.concat(['inverseOnSurface']).forEach(function (r) { out[r] = M.hexFromArgb(M.MaterialDynamicColors[r].getArgb(s)).toUpperCase(); });
    return { colors: out, s: s };
  }

  function argbHex(h) { return '0xFF' + h.slice(1); }

  function render() {
    var seed = normHex($('#seedText').value), err = $('#err');
    if (!seed) { err.textContent = 'Renk okunamadı. Örnek: #5B2BE0'; err.hidden = false; return; }
    err.hidden = true;
    $('#seed').value = seed.toLowerCase();
    var light = scheme(seed, false), dark = scheme(seed, true);
    var cur = theme === 'dark' ? dark.colors : light.colors;

    // Kucuk arayuz onizlemesi
    var pv = $('#preview');
    pv.textContent = '';
    pv.style.background = cur.surface; pv.style.color = cur.onSurface;
    pv.appendChild(el('div', { class: 'm3-card', style: 'background:' + cur.surfaceContainer + ';color:' + cur.onSurface }, [
      el('div', { class: 'm3-title', text: 'Haftalık özet' }),
      el('div', { class: 'm3-body', style: 'color:' + cur.onSurfaceVariant, text: 'Bu hafta 12 sipariş, 3 yeni müşteri.' }),
      el('div', { class: 'm3-actions' }, [
        el('span', { class: 'm3-btn', style: 'background:' + cur.primary + ';color:' + cur.onPrimary, text: 'Detay' }),
        el('span', { class: 'm3-btn tonal', style: 'background:' + cur.secondaryContainer + ';color:' + cur.onSecondaryContainer, text: 'Paylaş' }),
        el('span', { class: 'm3-btn outline', style: 'border-color:' + cur.outline + ';color:' + cur.primary, text: 'Vazgeç' })
      ])
    ]));
    pv.appendChild(el('div', { class: 'm3-chips' }, [
      el('span', { class: 'm3-chip', style: 'background:' + cur.tertiaryContainer + ';color:' + cur.onTertiaryContainer, text: 'Kampanya' }),
      el('span', { class: 'm3-chip', style: 'background:' + cur.errorContainer + ';color:' + cur.onErrorContainer, text: 'Gecikti' }),
      el('span', { class: 'm3-fab', style: 'background:' + cur.primaryContainer + ';color:' + cur.onPrimaryContainer, text: '+' })
    ]));

    var roles = $('#roles');
    roles.textContent = '';
    PAIRS.forEach(function (p) {
      var b = el('button', { type: 'button', class: 'role', style: 'background:' + cur[p[0]] + ';color:' + cur[p[1]], title: 'Kopyala' }, [
        el('span', { class: 'role-name', text: p[0] }), el('span', { class: 'role-hex', text: cur[p[0]] })
      ]);
      b.addEventListener('click', function () { T.copyText(cur[p[0]]); b.classList.add('copied'); setTimeout(function () { b.classList.remove('copied'); }, 900); });
      roles.appendChild(b);
    });

    // Tonal paletler
    var pal = $('#palettes');
    pal.textContent = '';
    var s = light.s, tones = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100];
    [['Primary', s.primaryPalette], ['Secondary', s.secondaryPalette], ['Tertiary', s.tertiaryPalette],
     ['Neutral', s.neutralPalette], ['Neutral variant', s.neutralVariantPalette], ['Error', s.errorPalette]].forEach(function (row) {
      var r = el('div', { class: 'tonal-row' }, [el('span', { class: 'tonal-name', text: row[0] })]);
      tones.forEach(function (t) {
        var hex = M.hexFromArgb(row[1].tone(t)).toUpperCase();
        var cell = el('button', { type: 'button', class: 'tone', style: 'background:' + hex + ';color:' + (t < 60 ? '#fff' : '#000'), title: 'Ton ' + t + ': ' + hex }, [el('span', { text: String(t) })]);
        cell.addEventListener('click', function () { T.copyText(hex); });
        r.appendChild(cell);
      });
      pal.appendChild(r);
    });

    // Kod
    var code = $('#code');
    code.textContent = '';
    codeFor($('#lang').value, seed, light.colors, dark.colors).forEach(function (x) { code.appendChild(T.codeBlock(x.label, x.code)); });
    if ($('#lang').value === 'flutter') code.appendChild(el('p', { class: 'field-hint', text: 'Kısa yol: ColorScheme.fromSeed(seedColor: Color(' + argbHex(seed) + ')) aynı şemayı üretir. Elle tanımlamak, Flutter sürümü değişse de renklerin sabit kalmasını sağlar.' }));
  }

  function codeFor(lang, seed, light, dark) {
    return [['Açık tema', light, 'light'], ['Koyu tema', dark, 'dark']].map(function (x) {
      var c = x[1], body;
      if (lang === 'flutter') {
        body = 'const ' + x[2] + 'Scheme = ColorScheme(\n  brightness: Brightness.' + x[2] + ',\n' +
          ROLES.map(function (r) { return '  ' + r + ': Color(' + argbHex(c[r]) + '),'; }).join('\n') +
          '\n  onInverseSurface: Color(' + argbHex(c.inverseOnSurface) + '),\n);';
      } else {
        body = 'val ' + x[2] + 'Scheme = ' + x[2] + 'ColorScheme(\n' +
          ROLES.filter(function (r) { return r !== 'shadow'; }).map(function (r) { return '    ' + r + ' = Color(' + argbHex(c[r]) + '),'; }).join('\n') +
          '\n    inverseOnSurface = Color(' + argbHex(c.inverseOnSurface) + '),\n)';
      }
      return { label: x[0], code: body };
    });
  }

  T.agent({
    name: 'material3_color_scheme',
    title: 'Material 3 renk şeması',
    description: 'Tek bir ana renkten (seed) Material Color Utilities (tonal spot) ile açık ve koyu Material 3 renk şemasını üretir. Tüm rol renklerini ve Flutter ColorScheme ya da Jetpack Compose kodunu döner.',
    inputSchema: {
      type: 'object',
      properties: {
        seed: { type: 'string', description: 'Ana renk, #RRGGBB ya da 0xFFRRGGBB.' },
        language: { type: 'string', enum: ['flutter', 'compose'], description: 'Üretilecek kod. Varsayılan flutter.' }
      },
      required: ['seed']
    },
    run: function (i) {
      var seed = normHex(i.seed);
      if (!seed) throw new Error('Renk okunamadı: ' + i.seed + '. Örnek: #5B2BE0');
      var light = scheme(seed, false).colors, dark = scheme(seed, true).colors;
      var code = codeFor(i.language === 'compose' ? 'compose' : 'flutter', seed, light, dark);
      return { seed: seed, light: light, dark: dark, light_code: code[0].code, dark_code: code[1].code };
    }
  });

  document.querySelectorAll('[data-theme]').forEach(function (b) {
    b.addEventListener('click', function () {
      theme = b.dataset.theme;
      document.querySelectorAll('[data-theme]').forEach(function (x) {
        x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false');
      });
      render();
    });
  });
  $('#seed').addEventListener('input', function () { $('#seedText').value = this.value.toUpperCase(); render(); });
  $('#seedText').addEventListener('input', render);
  $('#lang').addEventListener('change', render);
  render();
})();
