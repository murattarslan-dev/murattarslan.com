/* SSL pin hesaplayici: sertifikadan SPKI cikarir, SHA-256 ozetini Base64 verir. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;

  /* --- Kucuk bir DER okuyucu --- */
  function readTLV(buf, pos) {
    var start = pos;
    var tag = buf[pos++];
    var len = buf[pos++];
    if (len & 0x80) {
      var n = len & 0x7f;
      if (n === 0 || n > 4) throw new Error('Desteklenmeyen uzunluk');
      len = 0;
      for (var i = 0; i < n; i++) len = (len * 256) + buf[pos++];
    }
    if (pos + len > buf.length) throw new Error('Veri eksik');
    return { tag: tag, start: start, hdr: pos - start, len: len, body: pos, end: pos + len };
  }

  function children(buf, node) {
    var out = [], p = node.body;
    while (p < node.end) { var c = readTLV(buf, p); out.push(c); p = c.end; }
    return out;
  }

  function hex(buf, a, b) {
    var s = '';
    for (var i = a; i < b; i++) s += ('0' + buf[i].toString(16)).slice(-2);
    return s;
  }

  function decodeStr(buf, node) {
    var bytes = buf.subarray(node.body, node.end);
    if (node.tag === 0x1e) { // BMPString
      var s = '';
      for (var i = 0; i + 1 < bytes.length; i += 2) s += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      return s;
    }
    try { return new TextDecoder('utf-8').decode(bytes); } catch (e) { return ''; }
  }

  var NAME_OIDS = { '550403': 'CN', '55040a': 'O', '55040b': 'OU', '550406': 'C' };

  function readName(buf, node) {
    var parts = {};
    children(buf, node).forEach(function (set) {
      children(buf, set).forEach(function (atv) {
        var kv = children(buf, atv);
        if (kv.length < 2) return;
        var key = NAME_OIDS[hex(buf, kv[0].body, kv[0].end)];
        if (key && !parts[key]) parts[key] = decodeStr(buf, kv[1]);
      });
    });
    return parts;
  }

  function readTime(buf, node) {
    var s = String.fromCharCode.apply(null, buf.subarray(node.body, node.end));
    var y, rest;
    if (node.tag === 0x17) { y = parseInt(s.slice(0, 2), 10); y += y < 50 ? 2000 : 1900; rest = s.slice(2); }
    else { y = parseInt(s.slice(0, 4), 10); rest = s.slice(4); }
    return new Date(Date.UTC(y, +rest.slice(0, 2) - 1, +rest.slice(2, 4), +rest.slice(4, 6), +rest.slice(6, 8), +(rest.slice(8, 10) || 0)));
  }

  var KEY_ALGS = { '2a864886f70d010101': 'RSA', '2a8648ce3d0201': 'EC', '2b6570': 'Ed25519' };

  function keyAlg(buf, spki) {
    var algSeq = children(buf, spki)[0];
    var oid = children(buf, algSeq)[0];
    return KEY_ALGS[hex(buf, oid.body, oid.end)] || 'Bilinmeyen';
  }

  function parseCert(der) {
    var cert = readTLV(der, 0);
    var tbs = children(der, cert)[0];
    var f = children(der, tbs);
    var i = (f[0].tag === 0xa0) ? 1 : 0; // version alani istege bagli
    var issuer = f[i + 2], validity = f[i + 3], subject = f[i + 4], spki = f[i + 5];
    var v = children(der, validity);
    return {
      subject: readName(der, subject),
      issuer: readName(der, issuer),
      notBefore: readTime(der, v[0]),
      notAfter: readTime(der, v[1]),
      spki: der.subarray(spki.start, spki.end),
      alg: keyAlg(der, spki)
    };
  }

  function parseInput(text, binary) {
    var items = [];
    if (binary) {
      items.push({ type: 'CERTIFICATE', der: binary });
      return items;
    }
    var re = /-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/g, m;
    while ((m = re.exec(text))) {
      items.push({ type: m[1], der: T.b64ToBytes(m[2].replace(/[^A-Za-z0-9+/=]/g, '')) });
    }
    if (!items.length && /^[A-Za-z0-9+/=\s]+$/.test(text.trim()) && text.trim().length > 100) {
      items.push({ type: 'CERTIFICATE', der: T.b64ToBytes(text.replace(/\s+/g, '')) });
    }
    return items;
  }

  async function sha256b64(bytes) {
    var h = await crypto.subtle.digest('SHA-256', bytes);
    return T.bytesToB64(new Uint8Array(h));
  }

  function showError(msg) {
    var e = $('#err');
    e.textContent = msg; e.hidden = !msg;
  }

  async function run(binary) {
    showError('');
    var out = $('#result');
    out.textContent = '';
    var items;
    try { items = parseInput($('#pem').value, binary); }
    catch (e) { showError('Metin okunamadı. PEM bloğunun eksiksiz olduğundan emin ol.'); return; }
    if (!items.length) { showError('Sertifika bulunamadı. BEGIN CERTIFICATE ile başlayan bir blok yapıştır.'); return; }

    var host = ($('#host').value || 'api.example.com').trim();
    var pins = [], expiry = null;

    for (var k = 0; k < items.length; k++) {
      var it = items[k], info = null, spki;
      try {
        if (it.type === 'PUBLIC KEY') {
          spki = it.der;
          info = { alg: keyAlg(spki, readTLV(spki, 0)) };
        } else if (it.type === 'CERTIFICATE' || it.type === 'TRUSTED CERTIFICATE') {
          info = parseCert(it.der);
          spki = info.spki;
        } else {
          showError('"' + it.type + '" bloğu desteklenmiyor. Sertifika ya da BEGIN PUBLIC KEY bloğu kullan.');
          continue;
        }
      } catch (e) {
        showError((k + 1) + '. blok çözümlenemedi. Geçerli bir X.509 sertifikası olduğundan emin ol.');
        continue;
      }
      var pin = await sha256b64(spki);
      pins.push(pin);
      if (info.notAfter && (!expiry || info.notAfter < expiry)) expiry = info.notAfter;

      var rows = [];
      if (info.subject) rows.push(['Konu', info.subject.CN || info.subject.O || '-']);
      if (info.issuer) rows.push(['Veren', info.issuer.CN || info.issuer.O || '-']);
      rows.push(['Anahtar', info.alg]);
      if (info.notAfter) {
        var expired = info.notAfter < new Date();
        rows.push(['Geçerlilik', T.fmtDate(info.notBefore) + ' ile ' + T.fmtDate(info.notAfter) + ' arası']);
        rows.push(['Durum', expired ? 'Süresi doldu (' + T.relTime(info.notAfter) + ')' : 'Geçerli, ' + T.relTime(info.notAfter) + ' bitiyor']);
      }
      var dl = el('dl', { class: 'kv' });
      rows.forEach(function (r) { dl.appendChild(el('dt', { text: r[0] })); dl.appendChild(el('dd', { text: r[1] })); });

      var label = items.length > 1 ? (k === 0 ? 'Yaprak sertifika' : (k + 1) + '. sertifika') : 'Sonuç';
      out.appendChild(el('div', { class: 'card tool-panel' }, [
        el('h3', { text: label }), dl, T.codeBlock('SPKI pin (SHA-256)', 'sha256/' + pin)
      ]));
    }
    if (!pins.length) return;

    var okhttp = 'val certificatePinner = CertificatePinner.Builder()\n' +
      pins.map(function (p) { return '    .add("' + host + '", "sha256/' + p + '")'; }).join('\n') +
      '\n    .build()';
    var exp = expiry ? ' expiration="' + expiry.toISOString().slice(0, 10) + '"' : '';
    var nsc = '<network-security-config>\n    <domain-config>\n        <domain includeSubdomains="true">' + host + '</domain>\n' +
      '        <pin-set' + exp + '>\n' +
      pins.map(function (p) { return '            <pin digest="SHA-256">' + p + '</pin>'; }).join('\n') +
      '\n        </pin-set>\n    </domain-config>\n</network-security-config>';

    var notes = [];
    if (pins.length < 2) notes.push('Tek pin var. Android en az bir yedek pin önerir; ara sertifikayı ya da yedek anahtarı da ekle.');
    out.appendChild(el('div', { class: 'card tool-panel' }, [
      el('h3', { text: 'Kullanıma hazır çıktı' }),
      T.codeBlock('OkHttp (Kotlin)', okhttp),
      T.codeBlock('res/xml/network_security_config.xml', nsc),
      notes.length ? el('p', { class: 'tool-warn', text: notes.join(' ') }) : null
    ]));
  }

  T.agent({
    name: 'ssl_pin',
    title: 'SSL pin hesaplayıcı',
    description: 'PEM sertifika zincirinden ya da açık anahtardan SPKI SHA-256 pinlerini (Base64) hesaplar. Her sertifikanın konusunu, vereni ve geçerlilik tarihlerini; OkHttp CertificatePinner ve Android network_security_config.xml çıktısını döner.',
    inputSchema: {
      type: 'object',
      properties: {
        pem: { type: 'string', description: 'Bir ya da daha fazla -----BEGIN CERTIFICATE----- veya -----BEGIN PUBLIC KEY----- bloğu.' },
        host: { type: 'string', description: 'Pinlenecek alan adı. Varsayılan api.example.com.' }
      },
      required: ['pem']
    },
    run: async function (i) {
      var items = parseInput(String(i.pem || ''), null);
      if (!items.length) throw new Error('Sertifika bulunamadı. BEGIN CERTIFICATE ile başlayan bir blok gönder.');
      var host = String(i.host || 'api.example.com').trim(), certs = [], pins = [], expiry = null;
      for (var k = 0; k < items.length; k++) {
        var it = items[k], info;
        if (it.type === 'PUBLIC KEY') info = { alg: keyAlg(it.der, readTLV(it.der, 0)), spki: it.der };
        else if (it.type === 'CERTIFICATE' || it.type === 'TRUSTED CERTIFICATE') {
          try { info = parseCert(it.der); } catch (e) { throw new Error((k + 1) + '. blok çözümlenemedi.'); }
        } else throw new Error('"' + it.type + '" bloğu desteklenmiyor.');
        var pin = await sha256b64(info.spki);
        pins.push(pin);
        if (info.notAfter && (!expiry || info.notAfter < expiry)) expiry = info.notAfter;
        certs.push({ subject: info.subject ? (info.subject.CN || info.subject.O || null) : null,
                     issuer: info.issuer ? (info.issuer.CN || info.issuer.O || null) : null, key: info.alg,
                     not_before: info.notBefore ? info.notBefore.toISOString() : null,
                     not_after: info.notAfter ? info.notAfter.toISOString() : null,
                     expired: info.notAfter ? info.notAfter < new Date() : null, pin: 'sha256/' + pin });
      }
      var exp = expiry ? ' expiration="' + expiry.toISOString().slice(0, 10) + '"' : '';
      return {
        certificates: certs,
        okhttp: 'val certificatePinner = CertificatePinner.Builder()\n' + pins.map(function (p) { return '    .add("' + host + '", "sha256/' + p + '")'; }).join('\n') + '\n    .build()',
        network_security_config: '<network-security-config>\n    <domain-config>\n        <domain includeSubdomains="true">' + host + '</domain>\n        <pin-set' + exp + '>\n' +
          pins.map(function (p) { return '            <pin digest="SHA-256">' + p + '</pin>'; }).join('\n') + '\n        </pin-set>\n    </domain-config>\n</network-security-config>',
        warnings: pins.length < 2 ? ['Tek pin var. Android en az bir yedek pin önerir; ara sertifikayı ya da yedek anahtarı da ekle.'] : []
      };
    }
  });

  $('#run').addEventListener('click', function () { run(null); });
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var bytes = new Uint8Array(r.result);
      var text = new TextDecoder('utf-8').decode(bytes);
      if (text.indexOf('-----BEGIN') >= 0) { $('#pem').value = text; run(null); }
      else { $('#pem').value = ''; run(bytes); }
    };
    r.readAsArrayBuffer(f);
    e.target.value = '';
  });
})();
