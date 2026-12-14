/* JWT cozucu: header/payload'i acar, zaman alanlarini okunur yapar, imzayi Web Crypto ile dogrular. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var current = null;

  function b64urlToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return T.b64ToBytes(s);
  }

  function decodePart(s) {
    return JSON.parse(new TextDecoder('utf-8').decode(b64urlToBytes(s)));
  }

  var CLAIMS = {
    iss: 'Yayınlayan', sub: 'Konu (kullanıcı)', aud: 'Hedef kitle', exp: 'Son kullanma',
    nbf: 'Geçerlilik başlangıcı', iat: 'Oluşturulma', jti: 'Token kimliği'
  };

  function render() {
    var out = $('#result'), err = $('#err');
    out.textContent = ''; err.hidden = true; $('#verify').hidden = true; $('#verifyOut').textContent = '';
    current = null;
    var raw = $('#token').value.trim().replace(/^Bearer\s+/i, '');
    if (!raw) return;
    var parts = raw.split('.');
    if (parts.length !== 3) {
      err.textContent = parts.length === 5 ? 'Bu bir JWE (şifreli token). İçeriği anahtar olmadan çözülemez.' : 'Geçerli bir JWT üç parçadan oluşur: header.payload.imza';
      err.hidden = false; return;
    }
    var header, payload;
    try { header = decodePart(parts[0]); payload = decodePart(parts[1]); }
    catch (e) { err.textContent = 'Token çözülemedi. Kopyalarken eksik kalmış olabilir.'; err.hidden = false; return; }
    current = { parts: parts, header: header, payload: payload };

    var warns = [];
    var alg = String(header.alg || '');
    if (!alg || alg.toLowerCase() === 'none') warns.push('alg: none. Bu token imzasız; hiçbir sistem bunu kabul etmemeli.');

    var rows = [];
    Object.keys(CLAIMS).forEach(function (k) {
      if (payload[k] === undefined) return;
      var v = payload[k], text = Array.isArray(v) ? v.join(', ') : String(v);
      if ((k === 'exp' || k === 'nbf' || k === 'iat') && typeof v === 'number') {
        var d = new Date(v * 1000);
        text = T.fmtDate(d) + ' (' + T.relTime(d) + ')';
        if (k === 'exp' && d < new Date()) warns.push('Token\'ın süresi dolmuş: ' + T.relTime(d) + '.');
        if (k === 'nbf' && d > new Date()) warns.push('Token henüz geçerli değil: ' + T.relTime(d) + ' geçerli olacak.');
      }
      rows.push([CLAIMS[k] + ' (' + k + ')', text]);
    });
    if (payload.exp === undefined) warns.push('exp alanı yok. Bu token hiçbir zaman sona ermiyor.');

    var summary = el('div', { class: 'card tool-panel' }, [el('h3', { text: 'Özet' })]);
    var dl = el('dl', { class: 'kv' });
    dl.appendChild(el('dt', { text: 'Algoritma' })); dl.appendChild(el('dd', { text: alg || '-' }));
    if (header.typ) { dl.appendChild(el('dt', { text: 'Tür' })); dl.appendChild(el('dd', { text: header.typ })); }
    if (header.kid) { dl.appendChild(el('dt', { text: 'Anahtar kimliği (kid)' })); dl.appendChild(el('dd', { text: header.kid })); }
    rows.forEach(function (r) { dl.appendChild(el('dt', { text: r[0] })); dl.appendChild(el('dd', { text: r[1] })); });
    summary.appendChild(dl);
    warns.forEach(function (w) { summary.appendChild(el('p', { class: 'tool-warn', text: w })); });
    out.appendChild(summary);

    out.appendChild(el('div', { class: 'card tool-panel two-col' }, [
      T.codeBlock('Header', JSON.stringify(header, null, 2)),
      T.codeBlock('Payload', JSON.stringify(payload, null, 2))
    ]));

    var hs = /^HS(256|384|512)$/.test(alg), pk = /^(RS|PS|ES)(256|384|512)$/.test(alg);
    if (hs || pk) {
      $('#verify').hidden = false;
      $('#hmacBox').hidden = !hs;
      $('#pubBox').hidden = !pk;
    }
  }

  function pemToDer(pem) {
    var m = /-----BEGIN PUBLIC KEY-----([\s\S]*?)-----END PUBLIC KEY-----/.exec(pem);
    if (!m) throw new Error('BEGIN PUBLIC KEY bloğu bulunamadı.');
    return T.b64ToBytes(m[1].replace(/\s+/g, ''));
  }

  async function verify() {
    var out = $('#verifyOut');
    out.className = 'verdict'; out.textContent = '';
    if (!current) return;
    var alg = current.header.alg, bits = alg.slice(2), hash = 'SHA-' + bits;
    var data = new TextEncoder().encode(current.parts[0] + '.' + current.parts[1]);
    var sig = b64urlToBytes(current.parts[2]);
    var ok;
    try {
      if (alg.indexOf('HS') === 0) {
        var s = $('#secret').value;
        if (!s) throw new Error('Gizli anahtarı gir.');
        var keyBytes = $('#secretB64').checked ? T.b64ToBytes(s.replace(/-/g, '+').replace(/_/g, '/')) : new TextEncoder().encode(s);
        var key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: hash }, false, ['verify']);
        ok = await crypto.subtle.verify('HMAC', key, sig, data);
      } else {
        var der = pemToDer($('#pub').value);
        var params, algo;
        if (alg.indexOf('RS') === 0) { params = { name: 'RSASSA-PKCS1-v1_5', hash: hash }; algo = params; }
        else if (alg.indexOf('PS') === 0) { params = { name: 'RSA-PSS', hash: hash }; algo = { name: 'RSA-PSS', saltLength: +bits / 8 }; }
        else {
          var curve = { '256': 'P-256', '384': 'P-384', '512': 'P-521' }[bits];
          params = { name: 'ECDSA', namedCurve: curve }; algo = { name: 'ECDSA', hash: hash };
        }
        var pk = await crypto.subtle.importKey('spki', der, params, false, ['verify']);
        ok = await crypto.subtle.verify(algo, pk, sig, data);
      }
    } catch (e) {
      out.textContent = e.message && e.message.length < 80 ? e.message : 'Anahtar okunamadı.';
      out.classList.add('fail');
      return;
    }
    out.textContent = ok ? 'İmza geçerli' : 'İmza geçersiz';
    out.classList.add(ok ? 'pass' : 'fail');
  }

  $('#token').addEventListener('input', render);
  $('#verifyBtn').addEventListener('click', verify);
})();
