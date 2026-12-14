/* Push bildirimi icerigi olusturucu: FCM HTTP v1 ve APNs JSON'u, boyut denetimi. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var LIMIT = 4096;

  function addRow(k, v) {
    var key = el('input', { class: 'field mono', type: 'text', placeholder: 'anahtar', value: k || '' });
    var val = el('input', { class: 'field mono', type: 'text', placeholder: 'değer', value: v || '' });
    var del = el('button', { type: 'button', class: 'mini-btn', text: 'Sil' });
    var row = el('div', { class: 'data-row' }, [key, val, del]);
    del.addEventListener('click', function () { row.remove(); render(); });
    [key, val].forEach(function (i) { i.addEventListener('input', render); });
    $('#dataRows').appendChild(row);
  }

  function readData() {
    var d = {};
    document.querySelectorAll('.data-row').forEach(function (r) {
      var ins = r.querySelectorAll('input');
      var k = ins[0].value.trim();
      if (k) d[k] = ins[1].value; // FCM veri degerleri her zaman string olmali
    });
    return d;
  }

  function bytes(o) { return new TextEncoder().encode(JSON.stringify(o)).length; }

  function meter(label, n) {
    var pct = Math.min(100, n / LIMIT * 100);
    var over = n > LIMIT;
    return el('div', { class: 'meter' + (over ? ' over' : '') }, [
      el('div', { class: 'meter-head' }, [el('span', { text: label }), el('span', { text: n + ' / ' + LIMIT + ' bayt' + (over ? ' (sınır aşıldı)' : '') })]),
      el('div', { class: 'meter-bar' }, [el('span', { style: 'width:' + pct + '%' })])
    ]);
  }

  /* Saf uretim: secenekler nesnesinden FCM ve APNs ciktilari */
  function build(o) {
    var title = o.title || '', body = o.body || '', image = (o.image || '').trim();
    var dataOnly = !!o.dataOnly, data = o.data || {};
    var tType = o.targetType || 'token', target = (o.target || '').trim();

    // --- FCM HTTP v1 ---
    var msg = {};
    msg[tType] = target;
    if (!dataOnly) {
      msg.notification = { title: title, body: body };
      if (image) msg.notification.image = image;
    }
    if (Object.keys(data).length) msg.data = data;
    var android = { priority: o.aPriority || 'HIGH' };
    var ttl = parseInt(o.aTtl, 10);
    if (!isNaN(ttl)) android.ttl = ttl + 's';
    if ((o.aCollapse || '').trim()) android.collapse_key = o.aCollapse.trim();
    if (!dataOnly && (o.aChannel || '').trim()) android.notification = { channel_id: o.aChannel.trim() };
    msg.android = android;

    var aps = {};
    if (dataOnly) aps['content-available'] = 1;
    else {
      if ((o.iSound || '').trim()) aps.sound = o.iSound.trim();
      if (o.iBadge !== '' && o.iBadge != null && !isNaN(parseInt(o.iBadge, 10))) aps.badge = parseInt(o.iBadge, 10);
      if ((o.iThread || '').trim()) aps['thread-id'] = o.iThread.trim();
      if (o.iLevel) aps['interruption-level'] = o.iLevel;
      if (o.iMutable || image) aps['mutable-content'] = 1;
    }
    var headers = { 'apns-priority': dataOnly ? '5' : '10', 'apns-push-type': dataOnly ? 'background' : 'alert' };
    msg.apns = { headers: headers, payload: { aps: aps } };
    if (image && !dataOnly) msg.apns.fcm_options = { image: image };
    var fcm = { message: msg };

    // --- Dogrudan APNs ---
    var apnsAps = JSON.parse(JSON.stringify(aps));
    if (!dataOnly) apnsAps.alert = { title: title, body: body };
    var apns = Object.assign({ aps: apnsAps }, data);

    var warns = [];
    if (tType === 'token' && (!target || target === 'CIHAZ_TOKENI')) warns.push('Hedef token örnek değerde; gerçek cihaz token\'ını yaz.');
    if (dataOnly && !Object.keys(data).length) warns.push('Yalnızca veri mesajında en az bir veri alanı olmalı.');
    if (image && !/^https:\/\//.test(image)) warns.push('Bildirim görseli https adresi olmalı.');
    if (image && !o.iMutable) warns.push('iOS\'ta görselin görünmesi için mutable-content ve bir Notification Service Extension gerekir; mutable-content otomatik eklendi.');
    if (o.iLevel === 'critical') warns.push('critical seviyesi Apple\'dan özel izin (entitlement) ister.');
    var fcmBytes = bytes(fcm), apnsBytes = bytes(apns);
    if (fcmBytes > LIMIT) warns.push('FCM mesajı ' + LIMIT + ' bayt sınırını aşıyor.');
    if (apnsBytes > LIMIT) warns.push('APNs içeriği ' + LIMIT + ' bayt sınırını aşıyor.');

    var curl = 'curl -X POST \\\n  -H "Authorization: Bearer $ERISIM_TOKENI" \\\n  -H "Content-Type: application/json" \\\n' +
      '  https://fcm.googleapis.com/v1/projects/PROJE_KIMLIGI/messages:send \\\n  -d \'' + JSON.stringify(fcm).replace(/'/g, "'\\''") + '\'';
    return { fcm: fcm, apns: apns, headers: headers, curl: curl, fcmBytes: fcmBytes, apnsBytes: apnsBytes, warnings: warns };
  }

  function render() {
    var r = build({
      title: $('#title').value, body: $('#body').value, image: $('#image').value,
      dataOnly: $('#dataOnly').checked, data: readData(), targetType: $('#targetType').value, target: $('#target').value,
      aPriority: $('#aPriority').value, aTtl: $('#aTtl').value, aCollapse: $('#aCollapse').value, aChannel: $('#aChannel').value,
      iSound: $('#iSound').value, iBadge: $('#iBadge').value, iThread: $('#iThread').value, iLevel: $('#iLevel').value, iMutable: $('#iMutable').checked
    });
    var out = $('#out');
    out.textContent = '';
    var panel = el('div', { class: 'card tool-panel' }, [
      el('h3', { text: 'Çıktı' }),
      meter('FCM mesajı', r.fcmBytes),
      meter('APNs içeriği', r.apnsBytes),
      T.codeBlock('FCM HTTP v1 (messages:send gövdesi)', JSON.stringify(r.fcm, null, 2)),
      T.codeBlock('curl', r.curl),
      T.codeBlock('Doğrudan APNs içeriği', JSON.stringify(r.apns, null, 2)),
      T.codeBlock('APNs başlıkları', 'apns-push-type: ' + r.headers['apns-push-type'] + '\napns-priority: ' + r.headers['apns-priority'] + '\napns-topic: com.ornek.uygulama')
    ]);
    r.warnings.filter(function (w) { return w.indexOf('bayt sınırını') < 0; }).forEach(function (w) { panel.appendChild(el('p', { class: 'tool-warn', text: w })); });
    out.appendChild(panel);
  }

  T.agent({
    name: 'push_payload',
    title: 'Push bildirimi içeriği',
    description: 'FCM HTTP v1 messages:send gövdesini, curl komutunu ve doğrudan APNs içeriğini üretir; 4096 bayt sınırını ve iOS görsel, critical gibi sık hataları denetler.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' }, body: { type: 'string' },
        image: { type: 'string', description: 'İsteğe bağlı https görsel adresi.' },
        data: { type: 'object', additionalProperties: { type: 'string' }, description: 'Veri alanları; değerler string olmalı.' },
        data_only: { type: 'boolean', description: 'Yalnızca veri (sessiz) mesajı. Varsayılan false.' },
        target_type: { type: 'string', enum: ['token', 'topic', 'condition'], description: 'Varsayılan token.' },
        target: { type: 'string', description: 'Cihaz token\'ı, konu adı ya da koşul.' },
        android_priority: { type: 'string', enum: ['HIGH', 'NORMAL'] },
        android_ttl_seconds: { type: 'integer' },
        android_collapse_key: { type: 'string' },
        android_channel_id: { type: 'string' },
        ios_sound: { type: 'string' }, ios_badge: { type: 'integer' }, ios_thread_id: { type: 'string' },
        ios_interruption_level: { type: 'string', enum: ['passive', 'active', 'time-sensitive', 'critical'] },
        ios_mutable_content: { type: 'boolean' }
      }
    },
    run: function (i) {
      var data = {};
      Object.keys(i.data || {}).forEach(function (k) { data[k] = String(i.data[k]); });
      var r = build({
        title: i.title, body: i.body, image: i.image, dataOnly: i.data_only, data: data, targetType: i.target_type, target: i.target,
        aPriority: i.android_priority, aTtl: i.android_ttl_seconds, aCollapse: i.android_collapse_key, aChannel: i.android_channel_id,
        iSound: i.ios_sound, iBadge: i.ios_badge, iThread: i.ios_thread_id, iLevel: i.ios_interruption_level, iMutable: !!i.ios_mutable_content
      });
      return { fcm_message: r.fcm, curl: r.curl, apns_payload: r.apns, apns_headers: r.headers,
               fcm_bytes: r.fcmBytes, apns_bytes: r.apnsBytes, limit_bytes: LIMIT, warnings: r.warnings };
    }
  });

  document.querySelectorAll('.tool-panel input, .tool-panel select, .tool-panel textarea').forEach(function (i) {
    i.addEventListener('input', render); i.addEventListener('change', render);
  });
  $('#addData').addEventListener('click', function () { addRow(); });
  addRow('order_id', '1042');
  addRow('screen', 'order_detail');
  render();
})();
