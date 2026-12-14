/* dp / sp / px / pt donusturucu. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var ANDROID = [['ldpi', 0.75, 120], ['mdpi', 1, 160], ['hdpi', 1.5, 240], ['xhdpi', 2, 320], ['xxhdpi', 3, 480], ['xxxhdpi', 4, 640]];
  var IOS = [['@1x', 1], ['@2x', 2], ['@3x', 3]];

  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    return r.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  }

  var dsel = $('#dens');
  ANDROID.concat(IOS.map(function (x) { return [x[0], x[1]]; })).forEach(function (d) {
    var o = document.createElement('option');
    o.value = d[1]; o.textContent = d[0] + (d[2] ? ' (' + d[2] + ' dpi, ×' + d[1] + ')' : ' (×' + d[1] + ')');
    if (d[0] === 'xxhdpi') o.selected = true;
    dsel.appendChild(o);
  });

  function cell(label, value, unit) {
    var text = fmt(value) + ' ' + unit;
    var b = el('button', { type: 'button', class: 'unit-cell', title: 'Kopyala' }, [el('span', { class: 'u-label', text: label }), el('span', { class: 'u-val', text: text })]);
    b.addEventListener('click', function () { T.copyText(fmt(value).replace(',', '.')); });
    return b;
  }

  function render() {
    var v = parseFloat($('#val').value) || 0, unit = $('#unit').value, scale = +$('#scale').value / 100;
    $('#scaleVal').textContent = scale.toFixed(2).replace('.', ',');
    $('#densBox').hidden = unit !== 'px';
    // Her seyi once dp'ye (= pt) cevir
    var dp;
    if (unit === 'px') dp = v / +dsel.value;
    else if (unit === 'sp') dp = v * scale;
    else dp = v;

    var a = $('#android'); a.textContent = '';
    a.appendChild(cell('dp', dp, 'dp'));
    a.appendChild(cell('sp (ölçek ' + scale.toFixed(2).replace('.', ',') + ')', dp / scale, 'sp'));
    ANDROID.forEach(function (d) { a.appendChild(cell(d[0] + ' · ' + d[2] + ' dpi', dp * d[1], 'px')); });

    var i = $('#ios'); i.textContent = '';
    i.appendChild(cell('pt', dp, 'pt'));
    IOS.forEach(function (d) { i.appendChild(cell(d[0], dp * d[1], 'px')); });
  }

  var DENS = {};
  ANDROID.forEach(function (d) { DENS[d[0]] = d[1]; });
  IOS.forEach(function (d) { DENS[d[0]] = d[1]; });
  function r2(n) { return Math.round(n * 100) / 100; }

  T.agent({
    name: 'unit_convert',
    title: 'dp / sp / px dönüştürücü',
    description: 'Android dp, sp ve px ile iOS pt ve px arasında dönüşüm yapar. Değeri dp\'ye çevirip her Android yoğunluğu (ldpi..xxxhdpi) ve iOS ölçeği (@1x..@3x) için piksel karşılıklarını döner.',
    inputSchema: {
      type: 'object',
      properties: {
        value: { type: 'number', description: 'Dönüştürülecek değer.' },
        unit: { type: 'string', enum: ['dp', 'sp', 'px', 'pt'], description: 'Değerin birimi.' },
        density: { type: 'string', enum: Object.keys(DENS), description: 'Birim px ise pikselin ait olduğu yoğunluk. Varsayılan xxhdpi.' },
        font_scale: { type: 'number', description: 'sp için kullanıcının yazı ölçeği. Varsayılan 1.' }
      },
      required: ['value', 'unit']
    },
    run: function (i) {
      var v = Number(i.value), scale = Number(i.font_scale) || 1;
      if (!isFinite(v)) throw new Error('value bir sayı olmalı.');
      var dens = i.density || 'xxhdpi';
      if (!(dens in DENS)) throw new Error('Bilinmeyen yoğunluk: ' + dens);
      var dp = i.unit === 'px' ? v / DENS[dens] : i.unit === 'sp' ? v * scale : v;
      var android = { dp: r2(dp), sp: r2(dp / scale), px: {} }, ios = { pt: r2(dp), px: {} };
      ANDROID.forEach(function (d) { android.px[d[0]] = r2(dp * d[1]); });
      IOS.forEach(function (d) { ios.px[d[0]] = r2(dp * d[1]); });
      return { android: android, ios: ios };
    }
  });

  ['#val', '#unit', '#dens', '#scale'].forEach(function (s) { $(s).addEventListener('input', render); $(s).addEventListener('change', render); });
  render();
})();
