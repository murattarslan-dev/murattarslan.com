/* Blog listesi: site ici arama ve etiket suzgeci. Arama indeksi build sirasinda uretilir (search.json). */
(function () {
  'use strict';
  var input = document.getElementById('q');
  var status = document.getElementById('search-status');
  var rows = Array.prototype.slice.call(document.querySelectorAll('.post-row'));
  var tagBtns = Array.prototype.slice.call(document.querySelectorAll('.tag-filter .tag'));
  if (!input || !rows.length) return;

  var index = {};          // url -> aranacak metin
  var activeTag = '';

  /* Turkce buyuk/kucuk harf ve aksanlari esitler: "Güvenlik" ile "guvenlik" eslesir. */
  function norm(s) {
    return (s || '').toLocaleLowerCase('tr')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
      .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  }

  // Indeks gelene kadar karttaki gorunen metinle ara
  rows.forEach(function (r) { index[r.dataset.url] = norm(r.textContent); });
  fetch('/search.json').then(function (res) { return res.ok ? res.json() : []; }).then(function (data) {
    data.forEach(function (p) { index[p.u] = norm([p.t, p.d, (p.g || []).join(' '), p.x].join(' ')); });
    apply();
  }).catch(function () { /* indeks yoksa kart metniyle devam */ });

  function apply(push) {
    var words = norm(input.value).split(/\s+/).filter(Boolean);
    var shown = 0;
    rows.forEach(function (r) {
      var tags = (r.dataset.tags || '').split('|');
      var okTag = !activeTag || tags.indexOf(activeTag) >= 0;
      var text = index[r.dataset.url] || '';
      var okText = words.every(function (w) { return text.indexOf(w) >= 0; });
      var show = okTag && okText;
      r.hidden = !show;
      if (show) shown++;
    });
    tagBtns.forEach(function (b) {
      var on = b.dataset.tag === activeTag;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (!words.length && !activeTag) {
      status.hidden = true;
    } else {
      status.hidden = false;
      status.textContent = '';
      var msg = shown ? shown + ' yazı bulundu' : 'Bu aramaya uyan yazı yok';
      status.appendChild(document.createTextNode(msg + ' '));
      var clear = document.createElement('button');
      clear.type = 'button'; clear.className = 'mini-btn'; clear.textContent = 'Temizle';
      clear.addEventListener('click', function () { input.value = ''; activeTag = ''; apply(true); input.focus(); });
      status.appendChild(clear);
    }

    if (push) {
      var params = new URLSearchParams();
      if (input.value.trim()) params.set('q', input.value.trim());
      if (activeTag) params.set('etiket', activeTag);
      var qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    }
  }

  var timer;
  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { apply(true); }, 120); });
  tagBtns.forEach(function (b) {
    b.addEventListener('click', function () { activeTag = activeTag === b.dataset.tag ? '' : b.dataset.tag; apply(true); });
  });

  var params = new URLSearchParams(location.search);
  if (params.get('q')) input.value = params.get('q');
  if (params.get('etiket')) activeTag = params.get('etiket');
  apply(false);
})();
