/* Magaza metni sayaci: karakter / bayt sinirlari ve uyarilar. Taslaklar yalnizca bu tarayicida saklanir. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;
  var store = 'play';

  var FIELDS = {
    play: [
      { id: 'p-title', name: 'Uygulama adı', max: 30, rows: 1, title: true },
      { id: 'p-short', name: 'Kısa açıklama', max: 80, rows: 2 },
      { id: 'p-full', name: 'Tam açıklama', max: 4000, rows: 10 },
      { id: 'p-notes', name: 'Sürüm notları (Yenilikler)', max: 500, rows: 4 }
    ],
    apple: [
      { id: 'a-name', name: 'Uygulama adı', max: 30, min: 2, rows: 1 },
      { id: 'a-sub', name: 'Alt başlık (subtitle)', max: 30, rows: 1 },
      { id: 'a-kw', name: 'Anahtar kelimeler', max: 100, bytes: true, rows: 2, keywords: true, hint: 'Virgülle ayır, boşluk bırakma.' },
      { id: 'a-promo', name: 'Tanıtım metni (promotional text)', max: 170, rows: 3 },
      { id: 'a-desc', name: 'Açıklama', max: 4000, rows: 10 },
      { id: 'a-new', name: 'Bu sürümdeki yenilikler', max: 4000, rows: 4 }
    ]
  };

  // Play baslik politikasi: siralama, fiyat, promosyon cagristiran ifadeler
  var BANNED = ['en iyi', 'en popüler', '1 numara', 'bir numara', 'ücretsiz', 'bedava', 'indirim', 'kampanya', 'yeni', 'best', 'top', '#1', 'number one', 'free', 'sale', 'discount', 'new', 'hot', 'popular'];

  function chars(s) { return Array.from(s).length; }
  function bytes(s) { return new TextEncoder().encode(s).length; }
  function lower(s) { return s.toLocaleLowerCase('tr'); }

  function load(id) { try { return localStorage.getItem('magaza-metni:' + id) || ''; } catch (e) { return ''; } }
  function save(id, v) { try { localStorage.setItem('magaza-metni:' + id, v); } catch (e) { /* yoksay */ } }

  function checkField(f, v, nameSub) {
    var w = [];
    if (f.title && v) {
      var lv = lower(v);
      BANNED.forEach(function (b) {
        var re = new RegExp('(^|[^\\p{L}\\d#])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\d])', 'u');
        if (re.test(lv)) w.push('"' + b + '" ifadesi Play başlık politikasına takılabilir.');
      });
      if (/\p{Extended_Pictographic}/u.test(v)) w.push('Başlıkta emoji kullanılamaz.');
      if (v.length > 4 && v === v.toLocaleUpperCase('tr') && /\p{L}/u.test(v)) w.push('Tamamı büyük harf başlık, marka adı değilse reddedilebilir.');
    }
    if (f.min && v && chars(v.trim()) < f.min) w.push('En az ' + f.min + ' karakter olmalı.');
    if (f.keywords && v) {
      if (/,\s+|\s+,/.test(v)) w.push('Virgülün yanındaki boşluklar boşa bayt harcıyor.');
      var list = v.split(',').map(function (x) { return lower(x.trim()); }).filter(Boolean);
      var seen = {}, dup = [];
      list.forEach(function (k) { if (seen[k]) dup.push(k); seen[k] = true; });
      if (dup.length) w.push('Tekrar eden anahtar kelimeler: ' + dup.join(', '));
      var short = list.filter(function (k) { return chars(k) <= 2; });
      if (short.length) w.push('İki karakterden kısa kelimeler dikkate alınmaz: ' + short.join(', '));
      var nameWords = lower(nameSub === undefined ? (($('#f-a-name') || {}).value + ' ' + ($('#f-a-sub') || {}).value) : nameSub).split(/[^\p{L}\d]+/u).filter(function (x) { return x.length > 2; });
      var overlap = list.filter(function (k) { return nameWords.indexOf(k) >= 0; });
      if (overlap.length) w.push('Ad ya da alt başlıkta zaten geçen kelimeler: ' + overlap.join(', ') + '. Bunlar aranabilir durumda, burada yer kaplamasına gerek yok.');
      var tr = (v.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
      if (tr) w.push('Türkçe karakterler ' + tr + ' bayt fazladan yer tutuyor.');
    }
    return w;
  }

  function update(f) {
    var ta = $('#f-' + f.id), v = ta.value;
    save(f.id, v);
    var n = f.bytes ? bytes(v) : chars(v);
    var left = f.max - n;
    var c = $('#c-' + f.id);
    c.textContent = n + ' / ' + f.max + (f.bytes ? ' bayt' : '') + (left < 0 ? '  (' + (-left) + ' fazla)' : '');
    c.className = 'counter' + (left < 0 ? ' over' : left <= Math.max(3, f.max * 0.1) ? ' near' : '');
    var wbox = $('#w-' + f.id);
    wbox.textContent = '';
    checkField(f, v).forEach(function (w) { wbox.appendChild(el('p', { class: 'tool-warn', text: w })); });
  }

  function render() {
    var box = $('#fields');
    box.textContent = '';
    FIELDS[store].forEach(function (f) {
      var input = el(f.rows > 1 ? 'textarea' : 'input', { id: 'f-' + f.id, class: 'field', spellcheck: 'true' });
      if (f.rows > 1) input.setAttribute('rows', f.rows); else input.setAttribute('type', 'text');
      input.value = load(f.id);
      input.addEventListener('input', function () {
        update(f);
        if (f.id === 'a-name' || f.id === 'a-sub') update(FIELDS.apple[2]);
      });
      box.appendChild(el('div', { class: 'text-field' }, [
        el('div', { class: 'tf-head' }, [el('label', { class: 'field-label', for: 'f-' + f.id, text: f.name }), el('span', { id: 'c-' + f.id, class: 'counter' })]),
        input,
        f.hint ? el('p', { class: 'field-hint', text: f.hint }) : null,
        el('div', { id: 'w-' + f.id })
      ]));
    });
    FIELDS[store].forEach(update);
  }

  /* Ajan icin alan anahtarlari */
  var KEYS = { play: { title: 'p-title', short_description: 'p-short', full_description: 'p-full', release_notes: 'p-notes' },
               apple: { name: 'a-name', subtitle: 'a-sub', keywords: 'a-kw', promotional_text: 'a-promo', description: 'a-desc', whats_new: 'a-new' } };

  T.agent({
    name: 'store_listing_check',
    title: 'Mağaza metni denetleyici',
    description: 'Google Play ya da App Store mağaza metinlerini karakter ve bayt sınırlarına göre sayar. Play başlık politikası (ücretsiz, en iyi gibi ifadeler, emoji, tamamı büyük harf) ve App Store anahtar kelime sorunlarını (100 bayt, tekrar, boşluk, ad ile çakışma) denetler.',
    inputSchema: {
      type: 'object',
      properties: {
        store: { type: 'string', enum: ['play', 'apple'] },
        fields: { type: 'object', description: 'play için: title, short_description, full_description, release_notes. apple için: name, subtitle, keywords, promotional_text, description, whats_new. Yalnız denetlenecek alanları gönder.',
                  additionalProperties: { type: 'string' } }
      },
      required: ['store', 'fields']
    },
    run: function (i) {
      var st = i.store === 'apple' ? 'apple' : 'play', keys = KEYS[st], given = i.fields || {}, out = {};
      Object.keys(given).forEach(function (k) {
        if (!keys[k]) throw new Error('Bilinmeyen alan: ' + k + '. Geçerli alanlar: ' + Object.keys(keys).join(', '));
      });
      var nameSub = (given.name || '') + ' ' + (given.subtitle || '');
      FIELDS[st].forEach(function (f) {
        var key = Object.keys(keys).filter(function (k) { return keys[k] === f.id; })[0];
        if (given[key] === undefined) return;
        var v = String(given[key]), n = f.bytes ? bytes(v) : chars(v);
        out[key] = { length: n, limit: f.max, unit: f.bytes ? 'bayt' : 'karakter', over: n > f.max, warnings: checkField(f, v, nameSub) };
      });
      return { store: st, fields: out };
    }
  });

  document.querySelectorAll('[data-store]').forEach(function (b) {
    b.addEventListener('click', function () {
      store = b.dataset.store;
      /* Ajan icin alan anahtarlari */
  var KEYS = { play: { title: 'p-title', short_description: 'p-short', full_description: 'p-full', release_notes: 'p-notes' },
               apple: { name: 'a-name', subtitle: 'a-sub', keywords: 'a-kw', promotional_text: 'a-promo', description: 'a-desc', whats_new: 'a-new' } };

  T.agent({
    name: 'store_listing_check',
    title: 'Mağaza metni denetleyici',
    description: 'Google Play ya da App Store mağaza metinlerini karakter ve bayt sınırlarına göre sayar. Play başlık politikası (ücretsiz, en iyi gibi ifadeler, emoji, tamamı büyük harf) ve App Store anahtar kelime sorunlarını (100 bayt, tekrar, boşluk, ad ile çakışma) denetler.',
    inputSchema: {
      type: 'object',
      properties: {
        store: { type: 'string', enum: ['play', 'apple'] },
        fields: { type: 'object', description: 'play için: title, short_description, full_description, release_notes. apple için: name, subtitle, keywords, promotional_text, description, whats_new. Yalnız denetlenecek alanları gönder.',
                  additionalProperties: { type: 'string' } }
      },
      required: ['store', 'fields']
    },
    run: function (i) {
      var st = i.store === 'apple' ? 'apple' : 'play', keys = KEYS[st], given = i.fields || {}, out = {};
      Object.keys(given).forEach(function (k) {
        if (!keys[k]) throw new Error('Bilinmeyen alan: ' + k + '. Geçerli alanlar: ' + Object.keys(keys).join(', '));
      });
      var nameSub = (given.name || '') + ' ' + (given.subtitle || '');
      FIELDS[st].forEach(function (f) {
        var key = Object.keys(keys).filter(function (k) { return keys[k] === f.id; })[0];
        if (given[key] === undefined) return;
        var v = String(given[key]), n = f.bytes ? bytes(v) : chars(v);
        out[key] = { length: n, limit: f.max, unit: f.bytes ? 'bayt' : 'karakter', over: n > f.max, warnings: checkField(f, v, nameSub) };
      });
      return { store: st, fields: out };
    }
  });

  document.querySelectorAll('[data-store]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      render();
    });
  });
  render();
})();
