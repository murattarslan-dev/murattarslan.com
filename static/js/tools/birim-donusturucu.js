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

  ['#val', '#unit', '#dens', '#scale'].forEach(function (s) { $(s).addEventListener('input', render); $(s).addEventListener('change', render); });
  render();
})();
