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

  /* --- Alfa kanalsiz (24 bit RGB) PNG kodlayici ---
     canvas.toBlob her zaman RGBA PNG uretir; App Store ve Play ekran goruntulerinde alfa kanalini kabul etmez. */
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(parts) {
    var c = 0xFFFFFFFF;
    parts.forEach(function (b) { for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); });
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function chunk(type, data) {
    var len = new Uint8Array(4), tb = new TextEncoder().encode(type), crc = new Uint8Array(4);
    new DataView(len.buffer).setUint32(0, data.length);
    new DataView(crc.buffer).setUint32(0, crc32([tb, data]));
    return [len, tb, data, crc];
  }
  function canRgbPng() { return typeof CompressionStream !== 'undefined'; }
  async function rgbPng(canvas) {
    var W = canvas.width, H = canvas.height;
    var px = canvas.getContext('2d').getImageData(0, 0, W, H).data;
    var raw = new Uint8Array((W * 3 + 1) * H);
    for (var y = 0, o = 0; y < H; y++) {
      raw[o++] = 0; // filtre yok
      for (var x = 0, i = y * W * 4; x < W; x++, i += 4) { raw[o++] = px[i]; raw[o++] = px[i + 1]; raw[o++] = px[i + 2]; }
    }
    var z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    var ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer);
    dv.setUint32(0, W); dv.setUint32(4, H); ihdr[8] = 8; ihdr[9] = 2; // 8 bit, RGB
    var sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    var parts = [sig].concat(chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0)));
    return new Blob(parts, { type: 'image/png' });
  }

  /* WebMCP: araci sayfadaki tarayici ajanina cagrilabilir bir arac olarak acar.
     Destek yoksa hicbir sey yapmaz. Arac yine bu sayfada, ziyaretcinin tarayicisinda calisir. */
  function agent(def) {
    var mc = document.modelContext || navigator.modelContext;
    if (!mc || typeof mc.registerTool !== 'function') return;
    try {
      var p = mc.registerTool({
        name: def.name,
        title: def.title,
        description: def.description + ' Tüm işlem bu sayfada, tarayıcıda yapılır; girdi hiçbir sunucuya gönderilmez.',
        inputSchema: def.inputSchema,
        annotations: { readOnlyHint: true },
        execute: async function (input) { return def.run(input || {}); }
      });
      if (p && p.catch) p.catch(function (e) { console.warn('WebMCP', def.name, e); });
    } catch (e) { console.warn('WebMCP', def.name, e); }
  }

  w.Tools = { agent: agent, rgbPng: rgbPng, canRgbPng: canRgbPng, $: $, el: el, copyText: copyText, codeBlock: codeBlock, b64ToBytes: b64ToBytes,
              bytesToB64: bytesToB64, fmtDate: fmtDate, relTime: relTime };
})(window);
