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

  function render() {
    var title = $('#title').value, body = $('#body').value, image = $('#image').value.trim();
    var dataOnly = $('#dataOnly').checked, data = readData();
    var tType = $('#targetType').value, target = $('#target').value.trim();

    // --- FCM HTTP v1 ---
    var msg = {};
    msg[tType] = target;
    if (!dataOnly) {
      msg.notification = { title: title, body: body };
      if (image) msg.notification.image = image;
    }
    if (Object.keys(data).length) msg.data = data;
    var android = { priority: $('#aPriority').value };
    var ttl = parseInt($('#aTtl').value, 10);
    if (!isNaN(ttl)) android.ttl = ttl + 's';
    if ($('#aCollapse').value.trim()) android.collapse_key = $('#aCollapse').value.trim();
    if (!dataOnly && $('#aChannel').value.trim()) android.notification = { channel_id: $('#aChannel').value.trim() };
    msg.android = android;

    var aps = {};
    if (dataOnly) aps['content-available'] = 1;
    else {
      if ($('#iSound').value.trim()) aps.sound = $('#iSound').value.trim();
      if ($('#iBadge').value !== '') aps.badge = parseInt($('#iBadge').value, 10);
      if ($('#iThread').value.trim()) aps['thread-id'] = $('#iThread').value.trim();
      if ($('#iLevel').value) aps['interruption-level'] = $('#iLevel').value;
      if ($('#iMutable').checked || image) aps['mutable-content'] = 1;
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
    if (image && !$('#iMutable').checked) warns.push('iOS\'ta görselin görünmesi için mutable-content ve bir Notification Service Extension gerekir; mutable-content otomatik eklendi.');
    if ($('#iLevel').value === 'critical') warns.push('critical seviyesi Apple\'dan özel izin (entitlement) ister.');

    var out = $('#out');
    out.textContent = '';
    var curl = 'curl -X POST \\\n  -H "Authorization: Bearer $ERISIM_TOKENI" \\\n  -H "Content-Type: application/json" \\\n' +
      '  https://fcm.googleapis.com/v1/projects/PROJE_KIMLIGI/messages:send \\\n  -d \'' + JSON.stringify(fcm).replace(/'/g, "'\\''") + '\'';
    var panel = el('div', { class: 'card tool-panel' }, [
      el('h3', { text: 'Çıktı' }),
      meter('FCM mesajı', bytes(fcm)),
      meter('APNs içeriği', bytes(apns)),
      T.codeBlock('FCM HTTP v1 (messages:send gövdesi)', JSON.stringify(fcm, null, 2)),
      T.codeBlock('curl', curl),
      T.codeBlock('Doğrudan APNs içeriği', JSON.stringify(apns, null, 2)),
      T.codeBlock('APNs başlıkları', 'apns-push-type: ' + headers['apns-push-type'] + '\napns-priority: ' + headers['apns-priority'] + '\napns-topic: com.ornek.uygulama' + (dataOnly ? '' : ''))
    ]);
    warns.forEach(function (w) { panel.appendChild(el('p', { class: 'tool-warn', text: w })); });
    out.appendChild(panel);
  }

  document.querySelectorAll('.tool-panel input, .tool-panel select, .tool-panel textarea').forEach(function (i) {
    i.addEventListener('input', render); i.addEventListener('change', render);
  });
  $('#addData').addEventListener('click', function () { addRow(); });
  addRow('order_id', '1042');
  addRow('screen', 'order_detail');
  render();
})();
