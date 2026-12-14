/* App Links / Universal Links: dosya dogrulama ve olusturma. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var kind = 'android';
  var PKG_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
  var TEAM_RE = /^[A-Z0-9]{10}$/;

  function normSha(s) {
    var h = s.replace(/[^0-9a-f]/gi, '').toUpperCase();
    if (h.length !== 64) return null;
    return h.match(/.{2}/g).join(':');
  }

  function generate() {
    var obj;
    if (kind === 'android') {
      var shas = $('#sha').value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return normSha(x) || x; });
      obj = [{
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: $('#pkg').value.trim() || 'com.ornek.uygulama', sha256_cert_fingerprints: shas.length ? shas : ['PARMAK_IZI'] }
      }];
    } else {
      var appId = ($('#team').value.trim().toUpperCase() || 'TEAMID') + '.' + ($('#bundle').value.trim() || 'com.ornek.uygulama');
      var comps = $('#paths').value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (p) { return { '/': p }; });
      obj = { applinks: { details: [{ appIDs: [appId], components: comps.length ? comps : [{ '/': '/*' }] }] } };
      if ($('#webcred').checked) obj.webcredentials = { apps: [appId] };
    }
    $('#json').value = JSON.stringify(obj, null, 2);
    validate();
  }

  function validateAndroid(data, res, want) {
    if (!Array.isArray(data)) { res.err.push('Kök bir dizi ([ ... ]) olmalı.'); return; }
    if (!data.length) { res.err.push('Dizi boş.'); return; }
    var wantPkg = want.pkg, wantSha = want.sha;
    var foundPkg = false, foundSha = {};
    data.forEach(function (st, i) {
      var p = (i + 1) + '. kayıt: ';
      var rel = st.relation || [];
      if (!Array.isArray(rel) || rel.indexOf('delegate_permission/common.handle_all_urls') < 0) res.err.push(p + 'relation içinde "delegate_permission/common.handle_all_urls" yok; App Links doğrulanmaz.');
      var t = st.target || {};
      if (t.namespace !== 'android_app') { res.err.push(p + 'target.namespace "android_app" olmalı.'); return; }
      if (!t.package_name || !PKG_RE.test(t.package_name)) res.err.push(p + 'package_name geçersiz: ' + (t.package_name || '(boş)'));
      else res.ok.push(p + 'paket ' + t.package_name);
      if (wantPkg && t.package_name === wantPkg) foundPkg = true;
      var fps = t.sha256_cert_fingerprints;
      if (!Array.isArray(fps) || !fps.length) { res.err.push(p + 'sha256_cert_fingerprints boş ya da dizi değil.'); return; }
      fps.forEach(function (fp) {
        if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(fp)) {
          var n = normSha(String(fp));
          res.err.push(p + 'parmak izi biçimi hatalı: ' + fp + (n ? ' (doğrusu: ' + n + ')' : ''));
        } else foundSha[fp] = true;
      });
      res.ok.push(p + fps.length + ' parmak izi');
    });
    if (wantPkg && !foundPkg) res.err.push('Girdiğin paket adı (' + wantPkg + ') dosyada yok.');
    wantSha.forEach(function (s) { if (!foundSha[s]) res.err.push('Girdiğin parmak izi dosyada yok: ' + s.slice(0, 23) + '...'); });
    if (wantSha.length === 1) res.warn.push('Tek parmak izi var. Play App Signing kullanıyorsan hem yükleme anahtarının hem Play imza anahtarının parmak izini ekle.');
  }

  function validateIos(data, res, want) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) { res.err.push('Kök bir nesne ({ ... }) olmalı.'); return; }
    var al = data.applinks;
    if (!al) res.warn.push('applinks bölümü yok; Universal Links çalışmaz.');
    else {
      if (al.apps && al.apps.length) res.warn.push('applinks.apps eski biçimden kalma; boş bırakılabilir ya da silinebilir.');
      var det = al.details;
      if (!Array.isArray(det) || !det.length) res.err.push('applinks.details boş ya da dizi değil.');
      else det.forEach(function (d, i) {
        var p = (i + 1) + '. details: ';
        var ids = d.appIDs || (d.appID ? [d.appID] : []);
        if (d.appID && !d.appIDs) res.warn.push(p + 'appID (tekil) eski biçim; iOS 13 ve sonrası için appIDs dizisini kullan.');
        if (!ids.length) res.err.push(p + 'appIDs boş.');
        ids.forEach(function (id) {
          var m = /^([^.]+)\.(.+)$/.exec(id || '');
          if (!m || !TEAM_RE.test(m[1])) res.err.push(p + 'appID "TEAMID.bundle.id" biçiminde olmalı, Team ID 10 karakter büyük harf ve rakam: ' + id);
          else res.ok.push(p + id);
          var wantT = want.team, wantB = want.bundle;
          if (wantT && wantB && id !== wantT + '.' + wantB) res.warn.push(p + 'girdiğin Team ID ve Bundle ID (' + wantT + '.' + wantB + ') ile eşleşmiyor: ' + id);
        });
        if (d.components) {
          if (!Array.isArray(d.components)) res.err.push(p + 'components bir dizi olmalı.');
          else d.components.forEach(function (c) {
            if (!c['/'] && !c['#'] && !c['?']) res.warn.push(p + 'bir components öğesinde "/", "?" ya da "#" anahtarı yok.');
            if (c['/'] && c['/'][0] !== '/' && c['/'] !== '*') res.warn.push(p + 'yol "/" ile başlamalı: ' + c['/']);
          });
          res.ok.push(p + d.components.length + ' yol kuralı');
        } else if (d.paths) {
          res.warn.push(p + 'paths eski biçim; iOS 13 ve sonrasında components kullanılır.');
        } else res.err.push(p + 'components (ya da eski paths) yok; hiçbir bağlantı eşleşmez.');
      });
    }
    if (data.webcredentials) {
      var apps = data.webcredentials.apps;
      if (!Array.isArray(apps) || !apps.length) res.err.push('webcredentials.apps boş.');
      else res.ok.push('webcredentials: ' + apps.join(', '));
    }
  }

  /* Saf denetim: { res: {ok, warn, err}, data } */
  function check(k, txt, want) {
    var res = { ok: [], warn: [], err: [] }, data;
    try { data = JSON.parse(txt); }
    catch (e) { res.err.push('JSON okunamadı: ' + e.message); }
    if (data !== undefined) {
      if (k === 'android') validateAndroid(data, res, want); else validateIos(data, res, want);
      if (k === 'ios' && new TextEncoder().encode(txt).length > 128 * 1024) res.err.push('Dosya 128 KB sınırını aşıyor.');
    }
    return { res: res, data: data };
  }

  T.agent({
    name: 'app_links_check',
    title: 'App Links ve Universal Links denetleyici',
    description: 'Android assetlinks.json ya da iOS apple-app-site-association dosyasının içeriğini denetler: relation, paket adı, SHA-256 parmak izi biçimi, appIDs, Team ID, components ve eski biçimler. Beklenen paket, parmak izi, Team ID ve Bundle ID verilirse dosyayla eşleşmesini de kontrol eder. Dosyayı kendisi indirmez; içeriği göndermelisin.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string', enum: ['android', 'ios'] },
        file_content: { type: 'string', description: 'Dosyanın JSON içeriği.' },
        expected_package: { type: 'string', description: 'Android: beklenen paket adı.' },
        expected_sha256: { type: 'array', items: { type: 'string' }, description: 'Android: beklenen SHA-256 imza parmak izleri.' },
        expected_team_id: { type: 'string', description: 'iOS: beklenen Team ID.' },
        expected_bundle_id: { type: 'string', description: 'iOS: beklenen Bundle ID.' }
      },
      required: ['platform', 'file_content']
    },
    run: function (i) {
      var r = check(i.platform === 'ios' ? 'ios' : 'android', String(i.file_content || ''), {
        pkg: (i.expected_package || '').trim(), sha: (i.expected_sha256 || []).map(function (x) { return normSha(String(x)); }).filter(Boolean),
        team: (i.expected_team_id || '').trim().toUpperCase(), bundle: (i.expected_bundle_id || '').trim()
      });
      return { valid: !r.res.err.length, errors: r.res.err, warnings: r.res.warn, passed: r.res.ok };
    }
  });

  function validate() {
    var out = $('#out'), txt = $('#json').value.trim();
    out.textContent = '';
    if (!txt) return;
    var r = check(kind, txt, {
      pkg: $('#pkg').value.trim(), sha: $('#sha').value.split(/\n+/).map(normSha).filter(Boolean),
      team: $('#team').value.trim().toUpperCase(), bundle: $('#bundle').value.trim()
    });
    var res = r.res, data = r.data;
    var panel = el('div', { class: 'card tool-panel' }, [el('h3', { text: res.err.length ? 'Sorunlar var' : 'Dosya geçerli görünüyor' })]);
    var list = el('ul', { class: 'check-list' });
    res.err.forEach(function (x) { list.appendChild(el('li', { class: 'fail', text: x })); });
    res.warn.forEach(function (x) { list.appendChild(el('li', { class: 'warn', text: x })); });
    res.ok.forEach(function (x) { list.appendChild(el('li', { class: 'pass', text: x })); });
    panel.appendChild(list);
    if (data !== undefined && !res.err.length) panel.appendChild(T.codeBlock(kind === 'android' ? '.well-known/assetlinks.json' : '.well-known/apple-app-site-association', JSON.stringify(data, null, 2)));
    out.appendChild(panel);
  }

  document.querySelectorAll('[data-kind]').forEach(function (b) {
    b.addEventListener('click', function () {
      kind = b.dataset.kind;
      document.querySelectorAll('[data-kind]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      $('#androidBox').hidden = kind !== 'android';
      $('#iosBox').hidden = kind !== 'ios';
      $('#json').value = '';
      validate();
    });
  });
  $('#gen').addEventListener('click', generate);
  var timer;
  ['#json', '#pkg', '#sha', '#team', '#bundle'].forEach(function (s) {
    $(s).addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(validate, 200); });
  });
})();
