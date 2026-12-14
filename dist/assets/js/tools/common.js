/* Araclar icin ortak yardimcilar. Hicbir veri sunucuya gonderilmez. */
(function (w) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'text') n.textContent = attrs[k];
        else if (k === 'class') n.className = attrs[k];
        else n.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'Kopyalandı';
      btn.classList.add('copied');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('copied'); }, 1600);
    };
    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* sessiz */ }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* Kopyalanabilir kod blogu: baslik + kopyala dugmesi + pre */
  function codeBlock(label, text) {
    var btn = el('button', { type: 'button', class: 'mini-btn', text: 'Kopyala' });
    btn.addEventListener('click', function () { copyText(text, btn); });
    return el('div', { class: 'out-block' }, [
      el('div', { class: 'out-head' }, [el('span', { text: label }), btn]),
      el('pre', {}, [el('code', { text: text })])
    ]);
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  function fmtDate(d) {
    return d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  /* "3 gün sonra" / "2 saat önce" */
  function relTime(d) {
    var diff = d.getTime() - Date.now();
    var abs = Math.abs(diff);
    var units = [[86400000 * 365, 'yıl'], [86400000 * 30, 'ay'], [86400000, 'gün'], [3600000, 'saat'], [60000, 'dakika']];
    for (var i = 0; i < units.length; i++) {
      if (abs >= units[i][0]) {
        var n = Math.round(abs / units[i][0]);
        return n + ' ' + units[i][1] + (diff > 0 ? ' sonra' : ' önce');
      }
    }
    return diff > 0 ? 'birazdan' : 'az önce';
  }

  w.Tools = { $: $, el: el, copyText: copyText, codeBlock: codeBlock, b64ToBytes: b64ToBytes,
              bytesToB64: bytesToB64, fmtDate: fmtDate, relTime: relTime };
})(window);
